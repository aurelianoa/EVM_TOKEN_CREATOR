//SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
/*
 * IERC20PoolFactoryV2 interface
 */
/// @title IERC20PoolFactoryV2
/// @author Smithii

contract IERC20PoolFactoryV2 {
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
  ) external payable {}

  function createPoolWithNativetoken(
      address _token,
      uint _amountTokenDesired,
      uint _amountTokenMin,
      uint _amountETH,
      uint _amountETHMin,
      address _to,
      uint _deadline,
      bytes32 _projectId
    ) external payable {}

  function sortTokens(
    address tokenA,
    address tokenB
    ) internal pure returns (
      address token0, 
      address token1
    ) {}
  
  function pairFor(
    address tokenA,
    address tokenB
  ) public view returns (address pair) {}
}