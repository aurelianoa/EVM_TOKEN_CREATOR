// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* Indexer contract 
* This contract is used to index the projects and contracts deployed by the Factory contract
*/
/// @title Indexer
/// @author Smithii

import { Authorized } from "@privylabs/authorized/contracts/Authorized.sol";

contract Indexer is Authorized {
    /// Structs
    struct Contract {
        address contractAddress;
        string contracType;
    }
    struct Project {
            address owner;
            Contract [] contracts;
    }

    /// Mappings
    mapping(bytes32 => Project) public projects;
    mapping(address => bytes32) public projectIndex; /// hepler to get registered projects

    /// Errors
    error ProjectContractAlreadyRegistered();
    error ProjectIndexAlreadyRegistered();

    /// Events
    event ProjectRegistered(bytes32 projectId, address owner, address contractAddress, string contractType);

    
    constructor() {}

    /// 
    /// @param _projectId bytes32 projectId
    /// @param _owner the owner of the project
    /// @param _contract the contract address
    function registerProject(bytes32 _projectId, address _owner, address _contract, string memory _contractType) public onlyAuthorizedOperator {
        if(isProjectIndexRegistered(_projectId)) revert ProjectIndexAlreadyRegistered();
        if(isProjectRegistered(_contract)) revert ProjectContractAlreadyRegistered();
        
        Contract memory _contractInfo = Contract(
            _contract,
            _contractType
        );
        projects[_projectId].contracts.push(_contractInfo);
        projects[_projectId].owner = _owner;

        projectIndex[_contract] = _projectId;
        emit ProjectRegistered(_projectId, _owner, _contract, _contractType);
    }

    /// Check if the project is registered
    /// @param _projectAddress address of the project
    /// @return bool if the proyect is aleady registered
    function isProjectRegistered(address _projectAddress) public view returns(bool) {
        return projects[projectIndex[_projectAddress]].owner != address(0);
    }
    /// Check if the ProjectIndex is registered
    /// @param _projectId bytes32 projectId
    /// @return bool if the proyect is aleady registered
    function isProjectIndexRegistered(bytes32 _projectId) public view returns(bool) {
        return projects[_projectId].owner != address(0);
    }
    
    /// @param _projectAddress address of the project
    function getProjectOwner(address _projectAddress) public view returns(bool) {
        return projects[projectIndex[_projectAddress]].owner != address(0);
    }
    /// 
    /// @param _projectAddress address of the project
    /// @return address the owner of the project
    /// @return address[] the contracts of the project
    function getProjectInfoByProjectAddress(address _projectAddress) public view returns(address, Contract[] memory) {
        Project memory project = projects[projectIndex[_projectAddress]];
        return (project.owner, project.contracts);
    }
    /// 
    /// @param _projectId bytes32 projectId
    /// @return address the owner of the project
    /// @return address[] the contracts of the project 
    function getProjectInfoByIndex(bytes32 _projectId) public view returns(address, Contract[] memory) {
        Project memory project = projects[_projectId];
        return (project.owner, project.contracts);
    }

}