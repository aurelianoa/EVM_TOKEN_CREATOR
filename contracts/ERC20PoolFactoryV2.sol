// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
pragma abicoder v2;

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
/// @title PoolFactory Uniswap V2
/// @author Smithii
import { PayableV2 } from "./utils/PayableV2.sol";
import { IUniswapV2Router02 } from "@uniswap/v2-periphery/contracts/interfaces/IUniswapV2Router02.sol";
import { IUniswapV2Factory } from "@uniswap/v2-core/contracts/interfaces/IUniswapV2Factory.sol";
import { TransferHelper } from "@uniswap/lib/contracts/libraries/TransferHelper.sol";

contract ERC20PoolFactoryV2 is PayableV2 {

    IUniswapV2Router02 public immutable router;
    IUniswapV2Factory public immutable factory;
  
    constructor(
        address _router,
        address _factory,
        address _payments,
        string memory _serviceId
    ) PayableV2(_payments, _serviceId) {
        router = IUniswapV2Router02(_router);
        factory = IUniswapV2Factory(_factory);
    }
    /// events
    event PoolCreated(address pair, address indexed tokenA, address indexed tokenB, uint256 liquidity);

    /// create a pool on uniswap v2 with ERC20 tokens
    /// @param _tokenA the address of the first token
    /// @param _tokenB the address of the second token
    /// @param _amountADesired the amount of the first token desired to add to the pool
    /// @param _amountBDesired the amount of the second token desired to add to the pool
    /// @param _amountAMin the minimum amount of the first token to add to the pool
    /// @param _amountBMin the minimum amount of the second token to add to the pool
    /// @param _to the address to send the liquidity pool tokens to
    /// @param _deadline the deadline for the transaction
    /// @param _projectId the project id
    function createPool(
        address _tokenA,
        address _tokenB,
        uint256 _amountADesired,
        uint256 _amountBDesired,
        uint256 _amountAMin,
        uint256 _amountBMin,
        address _to,
        uint256 _deadline,
        bytes32 _projectId
    ) external payable {
        TransferHelper.safeTransferFrom(_tokenA, msg.sender, address(this), _amountADesired);
        TransferHelper.safeTransferFrom(_tokenB, msg.sender, address(this), _amountBDesired);
        TransferHelper.safeApprove(_tokenA, address(router), _amountADesired);
        TransferHelper.safeApprove(_tokenB, address(router), _amountBDesired);

        (uint256 amountA, uint256 amountB, uint256 liquidity) = router.addLiquidity(
            _tokenA,
            _tokenB,
            _amountADesired,
            _amountBDesired,
            _amountAMin,
            _amountBMin,
            _to,
            _deadline
        );        
        /// if amountA < _amountADesired, return the difference
        if(amountA < _amountADesired) {
            TransferHelper.safeTransfer(_tokenA, _to, _amountADesired - amountA);
        }
        /// if amountB < _amountBDesired, return the difference
        if(amountB < _amountBDesired) {
            TransferHelper.safeTransfer(_tokenB, _to, _amountBDesired - amountB);
        }
        /// pay for the service and emit the event
        address _pair = pairFor(_tokenA, _tokenB);
        payService(_projectId, _pair, 1);
        emit PoolCreated(_pair, _tokenA, _tokenB, liquidity);
        
    }
    /// create a pool on uniswap v2 with a native token
    /// @param _token the address of the token
    /// @param _amountTokenDesired the amount of the token desired to add to the pool
    /// @param _amountTokenMin the minimum amount of the token to add to the pool
    /// @param _amountETHMin the minimum amount of ETH to add to the pool
    /// @param _to the address to send the liquidity pool tokens to
    /// @param _deadline the deadline for the transaction
    /// @param _projectId the project id
    function createPoolWithNativetoken(
      address _token,
      uint _amountTokenDesired,
      uint _amountTokenMin,
      uint _amountETH,
      uint _amountETHMin,
      address _to,
      uint _deadline,
      bytes32 _projectId
    ) external payable {
        TransferHelper.safeTransferFrom(_token, msg.sender, address(this), _amountTokenDesired);
        TransferHelper.safeApprove(_token, address(router), _amountTokenDesired);
        
        (uint amountToken, uint amountETH, uint liquidity) = router.addLiquidityETH{value: _amountETH}(
            _token,
            _amountTokenDesired,
            _amountTokenMin,
            _amountETHMin,
            _to,
            _deadline
        );
        
        /// if amountToken < amountTokenDesired, return the difference
        if(amountToken < _amountTokenDesired) {
            TransferHelper.safeTransfer(_token, _to, _amountTokenDesired - amountToken);
        }
        /// if amountETH < _amountETH, return the difference
        if(amountETH < _amountETH) {
            payable(_to).transfer(_amountETH - amountETH);
        }
        /// pay for the service and emit the event
        address _weth = router.WETH();
        address _pair = pairFor(_token, _weth);
        payServiceWithPrice(_projectId, _token, 1, msg.value - _amountETH);
        emit PoolCreated(_pair, _token, _weth, liquidity);

    }

    /// @dev adapted from UniswapV2Library

    /// returns sorted token addresses, used to handle return values from pairs sorted in this order
    function sortTokens(address tokenA, address tokenB) internal pure returns (address token0, address token1) {
        require(tokenA != tokenB, 'UniswapV2Library: IDENTICAL_ADDRESSES');
        (token0, token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(token0 != address(0), 'UniswapV2Library: ZERO_ADDRESS');
    }

    /// calculates the CREATE2 address for a pair without making any external calls
    /// @param tokenA the address of the first token
    /// @param tokenB the address of the second token
    function pairFor(address tokenA, address tokenB) public view returns (address pair) {
        (address token0, address token1) = sortTokens(tokenA, tokenB);
        pair = address(uint160(uint256(keccak256(abi.encodePacked(
                hex'ff',
                address(factory),
                keccak256(abi.encodePacked(token0, token1)),
                hex'96e8ac4277198ff8b6f785478aa9a39f403cb768dd02cbee326c3e7da348845f' // init code hash
            )))));
    }
}