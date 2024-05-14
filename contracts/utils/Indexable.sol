// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title Indexable
/// @author Smithii

import { IIndexer } from "../interfaces/marketplace/IIndexer.sol";

abstract contract Indexable {
    address public indexer = address(0); 
    bytes32 public projectId;

    constructor(address _indexer) {
        indexer = _indexer;
    }
    /// Registers the project in the Indexer
    /// @param _projectId the project id
    /// @param _owner the owner of the project
    /// @param _contract the contract address
    /// @param _contractType the contract type eg. ERC20, ERC721
    function registerProject(
        bytes32 _projectId,
        address _owner,
        address _contract,
        string memory _contractType
    ) public {
        IIndexer(indexer).registerProject(_projectId, _owner, _contract, _contractType);
    }
}