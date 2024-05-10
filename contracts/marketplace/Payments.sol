// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/*
* Payments contract 
* This contract is used to pay the bills based on servicesId and projectId from the Indexer.
*/
/// @title Payments
/// @author Smithii

import { Authorized } from "@privylabs/authorized/contracts/Authorized.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Payments is Authorized, ReentrancyGuard {

    struct Service {
        bytes32 serviceId;
        uint256 pricePerItem;
        bool active;
    }

    struct Invoice {
        address user;
        Service service;
        uint256 qty;
        uint256 total;
        uint256 timestamp;
    }

    mapping(bytes32 => Service) public services;
    /// projectId from indexer => contract address => serviceId => Invoice
    mapping (bytes32 => 
        mapping(address => 
            mapping(bytes32 => Invoice))) public invoices;


    /// Events
    event ServiceAdded(bytes32 serviceId, string name, uint256 price);
    event ServiceSet(bytes32 serviceId, bool active);
    event ServicePaid(bytes32 projectId, address contractAddress, bytes32 serviceId, address user, uint256 amount, uint256 timestamp);

    /// Errors
    error ServiceNotActive(bytes32 serviceId);
    error InvalidTotalAmount();
    error ServiceAlreadyPaid(bytes32 projectId, address contractAddress, bytes32 serviceId);


    constructor() {}

    function addService(bytes32 _serviceId, uint256 _pricePerItem) public onlyAuthorizedOperator {
        services[_serviceId] = Service(_serviceId, _pricePerItem, false);
    }

    function setService(bytes32 _serviceId, bool _active) public onlyAuthorizedOperator {
        services[_serviceId].active = _active;
    }

    /// function payService by projectId and contract address
    /// @param _projectId bytes32 projectId
    /// @param _contract the contract address
    /// @param _serviceId the service id
    /// @param _qty the qty of items to pay
    function payService(bytes32 _projectId, address _contract, bytes32 _serviceId, uint256 _qty) public payable nonReentrant {
        if(!services[_serviceId].active) revert ServiceNotActive(_serviceId);
        uint256 total = services[_serviceId].pricePerItem * _qty;
        if(msg.value != total) revert InvalidTotalAmount();
        /// prevent double payment
        if(invoices[_projectId][_contract][_serviceId].timestamp != 0) revert ServiceAlreadyPaid(_projectId, _contract, _serviceId);

        invoices[_projectId][_contract][_serviceId] = Invoice(msg.sender, services[_serviceId], _qty, total, block.timestamp);
    }
    /// Withdraw per invoice
    /// @param _projectId the project id
    /// @param _contract the contract address
    /// @param _serviceId the service id
    /// @param _to the address to withdraw the balance
    function withdraw(bytes32 _projectId, address _contract, bytes32 _serviceId, address payable _to) public onlyAuthorizedAdmin {
        Invoice memory invoice = invoices[_projectId][_contract][_serviceId];
        _to.transfer(invoice.total);
        emit ServicePaid(_projectId, _contract, _serviceId, invoice.user, invoice.total, invoice.timestamp);
    }


    /// Withdraw the contract balance
    /// @param _to the address to withdraw the balance
    function withdrawAll(address payable _to) public onlyOwner {
        _to.transfer(address(this).balance);
    }

}