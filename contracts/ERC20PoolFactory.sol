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
/// @title PoolFactory
/// @author Smithii
import {Payable} from "./utils/Payable.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import {TransferHelper} from "@uniswap/v3-periphery/contracts/libraries/TransferHelper.sol";
import {IUniswapV3Factory} from '@uniswap/v3-core/contracts/interfaces/IUniswapV3Factory.sol';
import {IUniswapV3Pool} from '@uniswap/v3-core/contracts/interfaces/IUniswapV3Pool.sol';
import { Math } from "@openzeppelin/contracts/utils/math/Math.sol";
import {ArrayManager} from "./helpers/ArrayManager.sol";
import {
    INonfungiblePositionManager
} from './interfaces/INonfungiblePositionManager.sol';

contract ERC20PoolFactory is IERC721Receiver, ArrayManager, Payable {
    /// @dev The minimum tick that may be passed to #getSqrtRatioAtTick computed from log base 1.0001 of 2**-128
    int24 internal constant MIN_TICK = -887272;
    /// @dev The maximum tick that may be passed to #getSqrtRatioAtTick computed from log base 1.0001 of 2**128
    int24 internal constant MAX_TICK = -MIN_TICK;
    uint256 private constant padding = 100;
    // Constants
    uint256 private constant Q96 = 2 ** 96;
    struct Deposit {
        address owner;
        uint128 liquidity;
        address token0;
        address token1;
    }
    INonfungiblePositionManager public immutable nonfungiblePositionManager;
    IUniswapV3Factory public immutable v3Factory;
    /// events
    event PositionMinted(
        uint256 tokenId,
        uint128 liquidity,
        uint256 amount0,
        uint256 amount1
    );
    event FeesCollected(uint256 amount0, uint256 amount1);
    event LiquidityIncreased(
        uint256 liquidity,
        uint256 amount0,
        uint256 amount1
    );
    event LiquidityDecreased(uint256 amount0, uint256 amount1);

    /// mappings
    mapping(uint256 => Deposit) public deposits;
    mapping(address => uint256[]) public depositTokens;

    constructor(
        address _nonfungiblePositionManager,
        address _v3Factory,
        address _payments,
        string memory _serviceId
    ) Payable(_payments, _serviceId) {
        nonfungiblePositionManager = INonfungiblePositionManager(
            _nonfungiblePositionManager
        );
        v3Factory = IUniswapV3Factory(_v3Factory);
    }
    function encodePriceSqrt(uint256 reserve0, uint256 reserve1) public pure returns (uint160 sqrtPriceX96) {
        require(reserve0 > 0 && reserve1 > 0, "Reserves must be positive");
        uint256 ratio = Math.sqrt(((reserve1 * padding) / reserve0) / padding) * Q96;
        sqrtPriceX96 = uint160(ratio);
    }
    /// @inheritdoc IERC721Receiver
    
    function onERC721Received(
        address operator,
        address,
        uint256 tokenId,
        bytes calldata
    ) external override returns (bytes4) {
        // get position information
        _createDeposit(operator, tokenId);

        return this.onERC721Received.selector;
    }
    
    /// Create Depoisit function
    /// @param owner the owner of the deposit
    /// @param tokenId the id of the deposit
    function _createDeposit(address owner, uint256 tokenId) internal {
        (
            ,
            ,
            address token0,
            address token1,
            ,
            ,
            ,
            uint128 liquidity,
            ,
            ,
            ,

        ) = nonfungiblePositionManager.positions(tokenId);

        // set the owner and data for position
        // operator is msg.sender
        deposits[tokenId] = Deposit({
            owner: owner,
            liquidity: liquidity,
            token0: token0,
            token1: token1
        });
        uint256[] memory tokenIds = depositTokens[owner];
        if(!isInArray(tokenIds, tokenId)) {
            depositTokens[owner].push(tokenId);
        }
    }
    /// Creates a pool
    /// @param _token0 the address of the token0
    /// @param _token1 the address of the token1
    /// @param _amount0ToMint the amount of token0 to mint
    /// @param _amount1ToMint the amount of token1 to mint
    /// @param _fee the pool fee
    function _createPool (
        address _token0,
        address _token1,
        uint256 _amount0ToMint,
        uint256 _amount1ToMint,
        uint24 _fee
    ) internal {
        address pool = getPoolAddress(_token0, _token1, _fee);
        ///@notice do not create a pool if already exists
        if(pool == address(0)) {
            IUniswapV3Pool _pool = 
                IUniswapV3Pool(v3Factory.createPool(_token0, _token1, _fee));
            uint160 sqrtPriceX96 = 
                encodePriceSqrt(_amount0ToMint, _amount1ToMint);
            _pool.initialize(sqrtPriceX96);
        }
    }
    /// Gets the pool address
    /// @param token0 the base token
    /// @param token1 the qoute token
    /// @param fee the pool fee
    function getPoolAddress(
        address token0,
        address token1,
        uint24 fee
        ) public view returns (address pool) {
        return v3Factory.getPool(
            address(token0),
            address(token1),
            fee
        );
    }

    /// @notice Mint a new position, creates the pool and mints a token
    /// @param _token0 the address of the token0
    /// @param _token1 the address of the token1
    /// @param _amount0ToMint the amount of token0 to mint
    /// @param _amount1ToMint the amount of token1 to mint
    /// @param _fee the pool fee
    /// @return tokenId the id of the erc721
    /// @return liquidity the amount of liquidity
    /// @return amount0 the amount of token0
    /// @return amount1 the amount of token1
    function createAndMintNewPosition (
        address _token0,
        address _token1,
        uint256 _amount0ToMint,
        uint256 _amount1ToMint,
        uint24 _fee,
        bytes32 _projectId
    )
        external
        payable
        returns (
            uint256 tokenId,
            uint128 liquidity,
            uint256 amount0,
            uint256 amount1
        )
    {
        ///@notice guarantee always the same pool
        (
            address token0,
            address token1,
            uint256 amount0ToMint,
            uint256 amount1ToMint
        ) = _token0 < _token1 ? 
            (_token0, _token1, _amount0ToMint, _amount1ToMint) : 
            (_token1, _token0, _amount1ToMint, _amount0ToMint);

        _createPool(
            token0,
            token1,
            amount0ToMint,
            amount1ToMint,
            _fee
        );
        
        (
            tokenId,
            liquidity,
            amount0,
            amount1
        ) = _mintNewPosition(
            token0,
            token1,
            amount0ToMint,
            amount1ToMint,
            _fee
        );
        payService(_projectId, _token0, 1);
        return (tokenId, liquidity, amount0, amount1);
    }
    /// @notice Mint a new position
    /// @param _token0 the address of the token0
    /// @param _token1 the address of the token1
    /// @param _amount0ToMint the amount of token0 to mint
    /// @param _amount1ToMint the amount of token1 to mint
    /// @param _fee the pool fee
    /// @return tokenId the id of the erc721
    /// @return liquidity the amount of liquidity
    /// @return amount0 the amount of token0
    /// @return amount1 the amount of token1
    function mintNewPosition(
        address _token0,
        address _token1,
        uint256 _amount0ToMint,
        uint256 _amount1ToMint,
        uint24 _fee,
        bytes32 _projectId
    )
        external
        payable
        returns (
            uint256 tokenId,
            uint128 liquidity,
            uint256 amount0,
            uint256 amount1
        )
    {
        ///@notice guarantee always the same pool
        (
            address token0,
            address token1,
            uint256 amount0ToMint,
            uint256 amount1ToMint
        ) = _token0 < _token1 ? 
            (_token0, _token1, _amount0ToMint, _amount1ToMint) : 
            (_token1, _token0, _amount1ToMint, _amount0ToMint);

        (
            tokenId,
            liquidity,
            amount0,
            amount1
        ) = _mintNewPosition(
            token0,
            token1,
            amount0ToMint,
            amount1ToMint,
            _fee
        );
        payService(_projectId, _token0, 1);
        return (tokenId, liquidity, amount0, amount1);
    }
    /// @notice Mint a new position
    /// @param _token0 the address of the token0
    /// @param _token1 the address of the token1
    /// @param _amount0ToMint the amount of token0 to mint
    /// @param _amount1ToMint the amount of token1 to mint
    /// @param _fee the pool fee
    /// @return tokenId the id of the erc721
    /// @return liquidity the amount of liquidity
    /// @return amount0 the amount of token0
    /// @return amount1 the amount of token1
    function _mintNewPosition(
        address _token0,
        address _token1,
        uint256 _amount0ToMint,
        uint256 _amount1ToMint,
        uint24 _fee
    )
        internal
        returns (
            uint256 tokenId,
            uint128 liquidity,
            uint256 amount0,
            uint256 amount1
        )
    {   
        
        ///@notice transfer tokens to contract
        TransferHelper.safeTransferFrom(
            _token0,
            msg.sender,
            address(this),
            _amount0ToMint
        );
        
        TransferHelper.safeTransferFrom(
            _token1,
            msg.sender,
            address(this),
            _amount1ToMint
        );
            
        ///@notice Approve the position manager
        
        TransferHelper.safeApprove(
            _token0,
            address(nonfungiblePositionManager),
            _amount0ToMint
        );
        TransferHelper.safeApprove(
            _token1,
            address(nonfungiblePositionManager),
            _amount1ToMint
        );
       
        INonfungiblePositionManager.MintParams
            memory params = INonfungiblePositionManager.MintParams({
                token0: _token0,
                token1: _token1,
                fee: _fee,
                tickLower: MIN_TICK,
                tickUpper: MAX_TICK,
                amount0Desired: _amount0ToMint,
                amount1Desired: _amount1ToMint,
                amount0Min: 0,
                amount1Min: 0,
                recipient: address(this),
                deadline: block.timestamp
            });

        ///@dev must already be created and initialized in order to mint        
        (tokenId, liquidity, amount0, amount1) = nonfungiblePositionManager
            .mint(params);

        ///@notice Create a deposit
        _createDeposit(msg.sender, tokenId);
    
        ///@notice Remove allowance and refund in both assets.
        if (amount0 < _amount0ToMint) {
            TransferHelper.safeApprove(
                _token0,
                address(nonfungiblePositionManager),
                0
            );
            uint256 refund0 = _amount0ToMint - amount0;
            TransferHelper.safeTransfer(_token0, msg.sender, refund0);
        }

        if (amount1 < _amount1ToMint) {
            TransferHelper.safeApprove(
                _token1,
                address(nonfungiblePositionManager),
                0
            );
            uint256 refund1 = _amount1ToMint - amount1;
            TransferHelper.safeTransfer(_token1, msg.sender, refund1);
        }
        emit PositionMinted(tokenId, liquidity, amount0, amount1);
        return (tokenId, liquidity, amount0, amount1);
    }
    /// Collect all fees from a position
    /// @param tokenId The id of the erc721
    /// @return amount0 the amount of token0
    /// @return amount1 the amount of token1
    function collectAllFees(
        uint256 tokenId
    ) external returns (uint256 amount0, uint256 amount1) {
        // Caller must own the ERC721 position
        // Call to safeTransfer will trigger `onERC721Received` which must return the selector else transfer will fail
        nonfungiblePositionManager.safeTransferFrom(
            msg.sender,
            address(this),
            tokenId
        );

        // set amount0Max and amount1Max to uint256.max to collect all fees
        // alternatively can set recipient to msg.sender and avoid another transaction in `sendToOwner`
        INonfungiblePositionManager.CollectParams
            memory params = INonfungiblePositionManager.CollectParams({
                tokenId: tokenId,
                recipient: address(this),
                amount0Max: type(uint128).max,
                amount1Max: type(uint128).max
            });

        (amount0, amount1) = nonfungiblePositionManager.collect(params);

        // send collected feed back to owner
        _sendToOwner(tokenId, amount0, amount1);
        emit FeesCollected(amount0, amount1);
        return (amount0, amount1);
    }

    /// @notice Transfers funds to owner of NFT
    /// @param tokenId The id of the erc721
    /// @param amount0 The amount of token0
    /// @param amount1 The amount of token1
    function _sendToOwner(
        uint256 tokenId,
        uint256 amount0,
        uint256 amount1
    ) internal {
        // get owner of contract
        address owner = deposits[tokenId].owner;

        address token0 = deposits[tokenId].token0;
        address token1 = deposits[tokenId].token1;
        // send collected fees to owner
        TransferHelper.safeTransfer(token0, owner, amount0);
        TransferHelper.safeTransfer(token1, owner, amount1);
    }
    ///
    /// @param tokenId The id of the erc721
    /// @param amountAdd0 the amount to add of token0
    /// @param amountAdd1 the amount to add of token1
    /// @return liquidity the amount of liquidity
    /// @return amount0 the amount of token0
    /// @return amount1 the amount of token1
    function increaseLiquidityCurrentRange(
        uint256 tokenId,
        uint256 amountAdd0,
        uint256 amountAdd1
    ) external returns (uint128 liquidity, uint256 amount0, uint256 amount1) {
        TransferHelper.safeTransferFrom(
            deposits[tokenId].token0,
            msg.sender,
            address(this),
            amountAdd0
        );
        TransferHelper.safeTransferFrom(
            deposits[tokenId].token1,
            msg.sender,
            address(this),
            amountAdd1
        );

        TransferHelper.safeApprove(
            deposits[tokenId].token0,
            address(nonfungiblePositionManager),
            amountAdd0
        );
        TransferHelper.safeApprove(
            deposits[tokenId].token1,
            address(nonfungiblePositionManager),
            amountAdd1
        );

        INonfungiblePositionManager.IncreaseLiquidityParams
            memory params = INonfungiblePositionManager
                .IncreaseLiquidityParams({
                    tokenId: tokenId,
                    amount0Desired: amountAdd0,
                    amount1Desired: amountAdd1,
                    amount0Min: 0,
                    amount1Min: 0,
                    deadline: block.timestamp
                });

        (liquidity, amount0, amount1) = nonfungiblePositionManager
            .increaseLiquidity(params);

        emit LiquidityIncreased(liquidity, amount0, amount1);
    }
    ///
    /// @param tokenId The id of the erc721
    /// @param newLiquidity the new liquidity
    /// @return amount0 the amount of token0
    /// @return amount1 the amount of token1
    function decreaseLiquidity(
        uint256 tokenId,
        uint128 newLiquidity
    ) external returns (uint256 amount0, uint256 amount1) {
        // caller must be the owner of the NFT
        require(msg.sender == deposits[tokenId].owner, "Not the owner");
        // get liquidity data for tokenId
        uint128 liquidity = deposits[tokenId].liquidity;
        //uint128 halfLiquidity = liquidity / 2;
        require(
            newLiquidity < liquidity,
            "New liquidity must be lesser than current liquidity"
        );

        // amount0Min and amount1Min are price slippage checks
        // if the amount received after burning is not greater than these minimums, transaction will fail
        INonfungiblePositionManager.DecreaseLiquidityParams
            memory params = INonfungiblePositionManager
                .DecreaseLiquidityParams({
                    tokenId: tokenId,
                    liquidity: newLiquidity,
                    amount0Min: 0,
                    amount1Min: 0,
                    deadline: block.timestamp
                });

        (amount0, amount1) = nonfungiblePositionManager.decreaseLiquidity(
            params
        );

        /// @notice send liquidity back to owner
        _sendToOwner(tokenId, amount0, amount1);
        emit LiquidityDecreased(amount0, amount1);
        return (amount0, amount1);
    }

    /// @notice Transfers the NFT to the owner
    /// @param tokenId The id of the erc721
    function retrieveNFT(uint256 tokenId) external {
        // must be the owner of the NFT
        require(msg.sender == deposits[tokenId].owner, 'Not the owner');
        // transfer ownership to original owner
        nonfungiblePositionManager.safeTransferFrom(address(this), msg.sender, tokenId);
        //remove information related to tokenId
        delete deposits[tokenId];
        // removwe it from the array
        removeFromArray(depositTokens[msg.sender], findInArray(depositTokens[msg.sender], tokenId));
    }
    /// gets the deposit tokens of the user.
    /// @param user the address of the user
    function getUserDeposits(address user) external view returns (uint256[] memory) {
        return depositTokens[user];
    }
}
