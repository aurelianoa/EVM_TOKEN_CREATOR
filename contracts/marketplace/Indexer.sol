// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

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
 * Indexer contract
 * This contract is used to index the projects and contracts deployed by the Factory contract
 */
/// @title Indexer
/// @author Smithii

import {IIndexer} from "../interfaces/marketplace/IIndexer.sol";
import {Authorized} from "@privylabs/authorized/contracts/Authorized.sol";

contract Indexer is IIndexer, Authorized {
    /// Mappings
    mapping(bytes32 => Project) public projects;
    mapping(address => bytes32) public projectIndex; /// hepler to get registered projects

    constructor() {}

    /// @inheritdoc IIndexer
    function registerProject(
        bytes32 _projectId,
        address _owner,
        address _contract,
        string memory _contractType,
        string memory _name,
        string memory _symbol
    ) public onlyAuthorizedOperator {
        if (isContractRegistered(_contract))
            revert ProjectContractAlreadyRegistered();
        if (
            isProjectIndexRegistered(_projectId) &&
            projects[_projectId].owner != _owner
        ) revert ProjectIndexAlreadyRegistered();
        Contract memory _contractInfo = Contract(_contract, _contractType, _name, _symbol);
        projects[_projectId].contracts.push(_contractInfo);
        projects[_projectId].owner = _owner;

        projectIndex[_contract] = _projectId;
        emit ProjectRegistered(_projectId, _owner, _contract, _contractType);
    }

    /// @inheritdoc IIndexer
    function isProjectIndexRegistered(
        bytes32 _projectId
    ) public view returns (bool) {
        return projects[_projectId].owner != address(0);
    }
    /// @inheritdoc IIndexer
    function isContractRegistered(
        address _contract
    ) public view returns (bool) {
        return projects[projectIndex[_contract]].owner != address(0);
    }
    /// @inheritdoc IIndexer
    function getProjectOwner(bytes32 _projectId) public view returns (address) {
        return projects[_projectId].owner;
    }
    function getProjectAddressOwner(
        address _projectAddress
    ) public view returns (address) {
        return projects[projectIndex[_projectAddress]].owner;
    }
    /// @inheritdoc IIndexer
    function getProjectInfoByProjectAddress(
        address _projectAddress
    ) public view returns (address, Contract[] memory) {
        Project memory project = projects[projectIndex[_projectAddress]];
        return (project.owner, project.contracts);
    }
    /// @inheritdoc IIndexer
    function getProjectInfoByIndex(
        bytes32 _projectId
    ) public view returns (address, Contract[] memory) {
        Project memory project = projects[_projectId];
        return (project.owner, project.contracts);
    }
}
