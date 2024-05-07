// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* Factory contract 
* This contract is used to deploy smart contracts and register them in the Indexer contract
*/
/// @title Factory
/// @author Smithii

import { Authorized } from "@privylabs/authorized/contracts/Authorized.sol";
import { Create2 } from "@openzeppelin/contracts/utils/Create2.sol";
import { Indexer } from "./Indexer.sol";
import { Payments } from "./Payments.sol";


contract Factory is Authorized {
    address public indexer = address(0);
    address public payments = address(0); 
    string public feeName = "TokenCretionFee";

    constructor(address _indexer, address _payments) {
        indexer = _indexer;
        payments = _payments;
    }
    
    /// Deploys any contract and registers in the Indexer
    /// @param _projectId bytes32 projectId
    /// @param _owner the owner of the project
    /// @param _byteCode the contract bytecode
    /// @param _type the contract type
    function _deployContract(bytes32 _projectId, address _owner, bytes calldata _byteCode, string memory _type) internal returns(address) {       
        address resultedAddress = Create2.computeAddress(_projectId, keccak256(_byteCode));
        Indexer(indexer).registerProject(_projectId, _owner, resultedAddress, _type);
        address _contract = Create2.deploy(0, _projectId, _byteCode);
        require(_contract == resultedAddress, "Contract address mismatch");
        return _contract;
    }
    /// Deploys a contract from the AuthorizedOperator
    /// @param _projectId bytes32 projectId
    /// @param _owner the owner of the project
    /// @param _byteCode the contract bytecode
    /// @param _type the contract type
    function deployContract(bytes32 _projectId, address _owner, bytes calldata _byteCode, string memory _type) external onlyAuthorizedOperator {
        _deployContract(_projectId, _owner, _byteCode, _type);
    }
    /// Deploys a contract and pays the service creating fee
    /// @param _projectId bytes32 projectId
    /// @param _owner the owner of the project
    /// @param _byteCode the contract bytecode
    /// @param _type the contract type
    function deployContractAndPay(bytes32 _projectId, address _owner, bytes calldata _byteCode, string memory _type) external payable {
        address deployedContract = _deployContract(_projectId, _owner, _byteCode, _type);
        bytes32 _serviceId = keccak256(abi.encodePacked(feeName));
        // Pay the total of 1 token creation fee
        Payments(payments).payService{value:msg.value}(_projectId, deployedContract, _serviceId, 1); 
    }
}