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
import { Payable } from "./utils/Payable.sol";
import { IUniswapV2Router02 } from "@uniswap/v2-periphery/contracts/interfaces/IUniswapV2Router02.sol";
import { IUniswapV2Factory } from "@uniswap/v2-core/contracts/interfaces/IUniswapV2Factory.sol";
import { TransferHelper } from "@uniswap/lib/contracts/libraries/TransferHelper.sol";
import { Math } from "@openzeppelin/contracts/utils/math/Math.sol";
contract ERC20PoolFactoryV2 is Payable {

    IUniswapV2Router02 public immutable router;
    IUniswapV2Factory public immutable factory;
  
    constructor(
        address _router,
        address _factory,
        address _payments,
        string memory _serviceId
    ) Payable(_payments, _serviceId) {
        router = IUniswapV2Router02(_router);
        factory = IUniswapV2Factory(_factory);
    }
    /// events
    event PoolCreated(address indexed tokenA, address indexed tokenB, uint256 liquidity);
    /// 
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
        payService(_projectId, _tokenA, 1);
        emit PoolCreated(_tokenA, _tokenB, liquidity);
        
    }
    /// 
    /// @param token the address of the token
    /// @param amountTokenDesired the amount of the token desired to add to the pool
    /// @param amountTokenMin the minimum amount of the token to add to the pool
    /// @param amountETHMin the minimum amount of ETH to add to the pool
    /// @param to the address to send the liquidity pool tokens to
    /// @param deadline the deadline for the transaction
    /// @param _projectId the project id
    function createPoolWithNativetoken(
      address token,
      uint amountTokenDesired,
      uint amountTokenMin,
      uint _amountETH,
      uint amountETHMin,
      address to,
      uint deadline,
      bytes32 _projectId
    ) external payable {
        TransferHelper.safeTransferFrom(token, msg.sender, address(this), amountTokenDesired);
        TransferHelper.safeApprove(token, address(router), amountTokenDesired);
        
        (uint amountToken, uint amountETH, uint liquidity) = router.addLiquidityETH{value: _amountETH}(
            token,
            amountTokenDesired,
            amountTokenMin,
            amountETHMin,
            to,
            deadline
        );
        
        /// if amountToken < amountTokenDesired, return the difference
        if(amountToken < amountTokenDesired) {
            TransferHelper.safeTransfer(token, to, amountTokenDesired - amountToken);
        }
        /// if amountETH < msg.value, return the difference
        if(amountETH < _amountETH) {
            payable(to).transfer(_amountETH - amountETH);
        }
        
        payServiceWithPrice(_projectId, token, 1, msg.value - _amountETH);
        emit PoolCreated(token, router.WETH(), liquidity);

    }
}