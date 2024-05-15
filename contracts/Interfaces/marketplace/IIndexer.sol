// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* IIndexer Inteface 
*/
/// @title IIndexer
/// @author Smithii

interface IIndexer {
    /// Structs
    struct Contract {
        address contractAddress;
        string contracType;
    }
    struct Project {
        address owner;
        Contract [] contracts;
    }

    /// Errors
    error ProjectContractAlreadyRegistered();
    error ProjectIndexAlreadyRegistered();

    /// Events
    event ProjectRegistered(bytes32 projectId, address owner, address contractAddress, string contractType);

    /// Register a project in the Indexer
    /// @param _projectId bytes32 projectId
    /// @param _owner the owner of the project
    /// @param _contract the contract address
    function registerProject(
        bytes32 _projectId,
        address _owner,
        address _contract,
        string memory _contractType
    ) external;
    /// Check if the project is registered
    /// @param _projectAddress address of the project
    /// @return bool if the proyect is aleady registered
    function isProjectAddressRegistered(address _projectAddress) external returns(bool);
    /// Check if the ProjectIndex is registered
    /// @param _projectId bytes32 projectId
    /// @return bool if the proyect is aleady registered
    function isProjectIndexRegistered(bytes32 _projectId) external returns(bool);
    /// Check if a contract is registered in the project
    /// @param _contract the contract address
    /// @return bool if the proyect is aleady registered`
    function isProjectRegistered(address _contract) external returns(bool);
    /// @param _projectId the project Index
    function getProjectOwner(bytes32 _projectId) external returns(address);
    /// 
    /// @param _projectAddress address of the project
    function getProjectAddressOwner(address _projectAddress) external returns(address);
    /// 
    /// @param _projectAddress address of the project
    /// @return address the owner of the project
    /// @return address[] the contracts of the project
    function getProjectInfoByProjectAddress(
        address _projectAddress
    ) external returns(address, Contract[] memory);
    /// 
    /// @param _projectId bytes32 projectId
    /// @return address the owner of the project
    /// @return address[] the contracts of the project 
    function getProjectInfoByIndex(
        bytes32 _projectId
    ) external returns(address, Contract[] memory);

}