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
 * Payments contract
 * This contract is used to pay the bills based on servicesId and projectId from the Indexer.
 */
/// @title Payments
/// @author Smithii

import {IPayments} from "../interfaces/marketplace/IPayments.sol";
import {Authorized} from "@privylabs/authorized/contracts/Authorized.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Payments is IPayments, Authorized, ReentrancyGuard {
    mapping(bytes32 => Service) public services;
    /// projectId from indexer => contract address => serviceId => Invoice
    mapping(bytes32 => mapping(address => mapping(bytes32 => Invoice[])))
        public invoices;

    constructor() {}
    /// @inheritdoc IPayments
    function addService(
        bytes32 _serviceId,
        uint256 _pricePerItem
    ) public onlyAuthorizedOperator {
        services[_serviceId] = Service(_serviceId, _pricePerItem, false);
    }
    /// @inheritdoc IPayments
    function setService(
        bytes32 _serviceId,
        bool _active
    ) public onlyAuthorizedOperator {
        services[_serviceId].active = _active;
    }

    /// @inheritdoc IPayments
    function payService(
        bytes32 _projectId,
        address _contract,
        bytes32 _serviceId,
        uint256 _qty
    ) public payable nonReentrant {
        if (!services[_serviceId].active) revert ServiceNotActive(_serviceId);
        uint256 total = services[_serviceId].pricePerItem * _qty;
        if (msg.value != total) revert InvalidTotalAmount();

        Invoice memory invoice = Invoice(
            msg.sender,
            services[_serviceId],
            _qty,
            total,
            block.timestamp
        );
        invoices[_projectId][_contract][_serviceId].push(invoice);

        emit ServicePaid(
            _projectId,
            _contract,
            _serviceId,
            msg.sender,
            total,
            block.timestamp
        );
    }
    /// @inheritdoc IPayments
    function withdraw(
        bytes32 _projectId,
        address _contract,
        bytes32 _serviceId,
        address payable _to
    ) public onlyAuthorizedAdmin {
        Invoice[] memory _invoices = invoices[_projectId][_contract][
            _serviceId
        ];
        uint256 total = 0;
        for (uint256 i = 0; i < _invoices.length; i++) {
            total += _invoices[i].total;
        }
        _to.transfer(total);

        emit ServiceWithdraw(_projectId, _contract, _serviceId, total);
    }

    /// @inheritdoc IPayments
    function withdrawAll(address payable _to) public onlyAuthorizedAdmin {
        _to.transfer(address(this).balance);
    }
}
