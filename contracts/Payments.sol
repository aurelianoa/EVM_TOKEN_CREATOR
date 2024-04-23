// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Payments is Ownable, ReentrancyGuard {

    struct Service {
        bytes32 serviceId;
        string name;
        uint256 price;
        bool active;
    }

    struct Invoice {
        address user;
        Service service;
        uint256 amount;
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
    error InvalidAmount();
    error ServiceAlreadyPaid(bytes32 projectId, address contractAddress, bytes32 serviceId);


    constructor(address _owner) Ownable(_owner) {}

    function addService(bytes32 _serviceId, string memory _name, uint256 _price) public onlyOwner {
        services[_serviceId] = Service(_serviceId, _name, _price, false);
    }

    function setService(bytes32 _serviceId, bool active) public onlyOwner {
        services[_serviceId].active = active;
    }

    /// function payService by projectId and contract address
    /// @param _projectId bytes32 projectId
    /// @param _contract the contract address
    /// @param _serviceId the service id
    function payService(bytes32 _projectId, address _contract, bytes32 _serviceId) public payable nonReentrant {
        if(!services[_serviceId].active) revert ServiceNotActive(_serviceId);
        if(msg.value != services[_serviceId].price) revert InvalidAmount();
        /// prevent double payment
        if(invoices[_projectId][_contract][_serviceId].timestamp != 0) revert ServiceAlreadyPaid(_projectId, _contract, _serviceId);

        invoices[_projectId][_contract][_serviceId] = Invoice(msg.sender, services[_serviceId], msg.value, block.timestamp);
    }
    /// Withdraw the contract balance
    /// @param _to the address to withdraw the balance
    function withdraw(address payable _to) public onlyOwner {
        _to.transfer(address(this).balance);
    }

}