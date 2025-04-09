//SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
/*
 * IERC20Tokenfactory interface
 */
/// @title IERC20Tokenfactory
/// @author Smithii
contract IERC20Tokenfactory {
  struct TokenOptions {
    bytes32 _projectId;
    bytes  _byteCode;
    string _type;
    string _name;
    string _symbol;
    address[] _accounts;
    uint256[] _amounts;
  }
  function deployContract(
        bytes32 _projectId,
        bytes calldata _byteCode,
        string memory _type,
        string memory _name,
        string memory _symbol
    ) external payable {}
  function deployContract(
        bytes32 _projectId,
        bytes calldata _byteCode,
        string memory _type,
        string memory _name,
        string memory _symbol,
        address[] memory _accounts,
        uint256[] memory _amounts
    ) external payable {}
}