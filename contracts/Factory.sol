// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* Factory contract 
* This contract is used to deploy smart contracts and register them in the Indexer contract
*/
/// @author Smithii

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
    /// @param _byteCode the contract bytecode
    /// @param _type the contract type
    function deployContract(bytes32 _projectId, address _owner, bytes calldata _byteCode, string memory _type) public {       
        address resultedAddress = Create2.computeAddress(_projectId, keccak256(_byteCode));
        Indexer(indexer).registerProject(_projectId, _owner, resultedAddress, _type);
        address _contract = Create2.deploy(0, _projectId, _byteCode);
        require(_contract == resultedAddress, "Contract address mismatch");
    }
}