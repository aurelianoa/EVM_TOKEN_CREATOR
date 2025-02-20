// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/*

                                                                                                    
                    &&&&&& &&&&&                                        &%                          
                     &&&&&&&&&&&&&&&                               && &&&&&&&&&&%                   
                     &&&&&&&      &&&&&                          #&&&&&&&&&&&&&                     
                     &&&&&  &&&&&&&   &&                      &&&&    &%  &&&&&&&                   
                        &&. &&&&&&&&&&                        &  %&&&&&&&  &&&&                     
                        &&&&  *&&&&&&&&&                       &&&&&&&&&  &&&&                      
                           .&&&   &&&&&&&&                   &&&&&&&&   &&&                         
                                    .&&&&&&&               &&&&&&&   &&&%                           
                                       &&&&&&             &&&&&&                                    
                                         &&&&&          /&&&&.                                      
                                           &&&&  %&&&  #&&&,                                        
                                   &&&&(     &&&&&&&&&&&&&                                          
                               &&&&&&&&&&&&&&&&&&&&&&&&&&&&   &&&&&&&&&&                            
                             &&&%        &&&&&&&&&&&&&&&&&&&&&&&&&     &&&                          
                            &&&    &&&*    &&&&&&&&&&&&&&&&&&&&&         &&*                        
                           &&&   .&&&&&&   &&&&&&&&&&&&&&&&&&&&   &&&&&   &&                        
                           &&&   #&&&&&&   &&&&&&&&&&&&&&&&&&&&&  &&&&&   &&                        
                            &&&    &&&&    &&&&&&&&&&&&&&&&&&&&&&  #&&   &&&                        
                             &&&         &&&&&&&&&&&&&&&&&&&&&&&&,     *&&&                         
                              (&&&&&&&&&&&&&&&&&&&&          &&&&&&&&&&&%                           
                                  &&&&&&&&&&&&&&&&&          &&&&&                                  
                                    &&&&&&&&&&&&&&&&&&    %&&&&&&&                                  
                                    &&&&&&&&&&&&&&&&&&&&&&&&&&&&&&#                                 
                                      &&&&&&&&&&&&&&&&&&&&&&&&&&&&                                  
                                           &&&&&&&&&&&&&&&&&&&&                                     

*/
/*
 * Pool Factory contract
 * This contract is used to create a liquidity pool on Uniswap V3
 */
/// @title PoolFactory Packake Swap BNB
/// @author Smithii
import { PayableV2 } from "./utils/PayableV2.sol";
import { LiquidityAmounts } from "./libraries/LiquidityAmounts.sol";
import { TransferHelper } from "@uniswap/lib/contracts/libraries/TransferHelper.sol";
import { TickMath } from "./libraries/TickMath.sol";
import { Planner, Plan } from "./libraries/Planner.sol";
import { IPoolManager } from "./interfaces/IPoolManager.sol";
import { PoolKey } from "./types/PoolKey.sol";
import { IHooks } from "./interfaces/IHooks.sol";
import { CLPoolParametersHelper } from "./libraries/CLPoolParametersHelper.sol";
import { IAllowanceTransfer } from "./interfaces/IAllowanceTransfer.sol";

struct PositionConfig {
    PoolKey poolKey;
    int24 tickLower;
    int24 tickUpper;
}

interface IPositionManager {
  function nextTokenId() external view returns (uint256);
  function modifyLiquidities(bytes memory data, uint256 deadline)
        external;
}

contract ERC20PoolFactoryPS is PayableV2 {
  using Planner for Plan;
  using CLPoolParametersHelper for bytes32;
  IPoolManager public immutable poolManager;
  IPositionManager public immutable positionManager;
  IAllowanceTransfer public immutable permit2;
  uint160 public constant SQRT_RATIO_1_1 = 79228162514264337593543950336;
  uint256 constant CL_MINT_POSITION = 0x02;
  constructor(
        address _poolManager,
        address _positionManager,
        address _permit2,
        address _payments,
        string memory _serviceId
    ) PayableV2(_payments, _serviceId) {
        poolManager = IPoolManager(_poolManager);
        positionManager = IPositionManager(_positionManager);
        permit2 = IAllowanceTransfer(_permit2);
    }
    /// events
    event PoolCreated(PoolKey key, address indexed tokenA, address indexed tokenB);

    function orderTokens(address tokenA, address tokenB) public pure returns (address, address) {
        return tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
    }

    /// create a pool on uniswap v2 with ERC20 tokens
    /// @param _tokenA the address of the first token
    /// @param _tokenB the address of the second token
    /// @param _amountADesired the amount of the first token desired to add to the pool
    /// @param _amountBDesired the amount of the second token desired to add to the pool
    /// @param _to the address to send the liquidity pool tokens to
    /// @param _projectId the project id
    function createPool(
        address _tokenA,
        address _tokenB,
        uint256 _amountADesired,
        uint256 _amountBDesired,
        address _to,
        bytes32 _projectId
    ) external payable {
        TransferHelper.safeTransferFrom(_tokenA, msg.sender, address(this), _amountADesired);
        TransferHelper.safeTransferFrom(_tokenB, msg.sender, address(this), _amountBDesired);
        
        permit2.approve(address(_tokenA), address(positionManager), uint160(_amountADesired), type(uint48).max);
        permit2.approve(address(_tokenB), address(positionManager), uint160(_amountBDesired), type(uint48).max);

        TransferHelper.safeApprove(_tokenA, address(permit2), _amountADesired);
        TransferHelper.safeApprove(_tokenB, address(permit2), _amountBDesired);
        
        // create the pool key
        (address _currency0, address _currency1) = orderTokens(_tokenA, _tokenB);

        PoolKey memory key = PoolKey({
            currency0: _currency0,
            currency1: _currency1,
            hooks: IHooks(address(0)),
            poolManager: poolManager,
            fee: uint24(3000), // 0.3% fee
            // tickSpacing: 10
            parameters: bytes32(0).setTickSpacing(10)
        });
        
        // initialize pool at 1:1 price point (assume stablecoin pair)
         
        poolManager.initialize(key, SQRT_RATIO_1_1, new bytes(0));
        
        /// add liquidity with amount0Max and amount1Max
        addLiquidity(key, uint128(_amountADesired), uint128(_amountBDesired), -60, 60, _to);

        /// pay for the service and emit the event
        payService(_projectId, _tokenA, 1);

        emit PoolCreated(key, _tokenA, _tokenB);
        
    }

    function addLiquidity(
        PoolKey memory key,
        uint128 amount0Max,
        uint128 amount1Max,
        int24 tickLower,
        int24 tickUpper,
        address recipient
    ) internal returns (uint256 tokenId) {
        tokenId = positionManager.nextTokenId();

        (uint160 sqrtPriceX96,,,) = poolManager.getSlot0(toId(key));
        uint256 liquidity = LiquidityAmounts.getLiquidityForAmounts(
            sqrtPriceX96,
            TickMath.getSqrtRatioAtTick(tickLower),
            TickMath.getSqrtRatioAtTick(tickUpper),
            amount0Max,
            amount1Max
        );
        PositionConfig memory config = PositionConfig({poolKey: key, tickLower: tickLower, tickUpper: tickUpper});
        Plan memory planner = Planner.init().add(
            CL_MINT_POSITION, abi.encode(config, liquidity, amount0Max, amount1Max, recipient, new bytes(0))
        );
        PoolKey memory poolKey = PoolKey(
            key.currency0,
            key.currency1,
            key.hooks,
            key.poolManager,
            key.fee,
            key.parameters
        );
        bytes memory data = planner.finalizeModifyLiquidityWithClose(poolKey);
        positionManager.modifyLiquidities(data, block.timestamp);
    }

    function poolId(address _tokenA, address _tokenB) public view returns (bytes32) {
        (address _currency0, address _currency1) = orderTokens(_tokenA, _tokenB);
        PoolKey memory key =
            PoolKey({
                currency0: _currency0,
                currency1: _currency1,
                hooks: IHooks(address(0)),
                poolManager: poolManager,
                fee: uint24(3000), // 0.3% fee
                // tickSpacing: 10
                parameters: bytes32(0).setTickSpacing(10)
            });
        return toId(key);
    }

    function toId(PoolKey memory poolKey) internal pure returns (bytes32 _poolId) {
        assembly ("memory-safe") {
            _poolId := keccak256(poolKey, mul(32, 6))
        }
    }
}

