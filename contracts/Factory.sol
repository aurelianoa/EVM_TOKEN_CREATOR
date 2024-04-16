// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import { Authorized } from "@privylabs/authorized/contracts/Authorized.sol";
import { Indexer } from "./Indexer.sol";
import { Create2 } from "@openzeppelin/contracts/utils/Create2.sol";

contract Factory is Authorized {
    address indexer = address(0);

    constructor(address _indexer) {
        indexer = _indexer;
    }
    
    /// Deploys any contract and registers in the Indexer
    /// @param _projectId bytes32 projectId
    /// @param _owner the owner of the project
    /// @param byteCode the contract bytecode
    function deployContract(bytes32 _projectId, address _owner, bytes calldata byteCode) public {
        Indexer _indexer = Indexer(indexer);
        
        if(_indexer.isProjectIndexRegistered(_projectId)) revert("ProjectIndexAlreadyRegistered");
        address resultedAddress = Create2.computeAddress(_projectId, keccak256(byteCode));
        if(_indexer.isProjectRegistered(resultedAddress)) revert("ProjectContractAlreadyRegistered");
        address _contract = Create2.deploy(0, _projectId, byteCode);
        Indexer(indexer).registerProject(_projectId, _owner, address(_contract));
    }
}