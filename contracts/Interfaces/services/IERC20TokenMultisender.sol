//SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
/*
 * IERC20TokenMultisender interface
 */
/// @title IERC20TokenMultisender
/// @author Smithii

contract IERC20TokenMultisender {
  function airdropTokens(
        bytes32 _projectId,
        address _token,
        address[] calldata _addresses,
        uint256[] calldata _amounts,
        uint256 _totalAmount
    ) external payable {}
}