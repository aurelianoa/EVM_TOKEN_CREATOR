// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title Payable
/// @author Smithii

import {IPayments} from "../interfaces/marketplace/IPayments.sol";

abstract contract PayableV3 {
    address public payments = address(0);
    bytes32 public serviceId;

    constructor(address _payments) {
        payments = _payments;
    }
    ///
    /// @param _projectId the project id
    /// @param _token the token address
    /// @param qty the qty of items to pay
    function payService(
        bytes32 _projectId,
        bytes32 _serviceId, 
        address _token,
        uint256 qty
    ) public payable {
        IPayments(payments).payService{value: msg.value}(
            _projectId,
            _token,
            _serviceId,
            qty
        );
    }
     ///
    /// @param _projectId the project id
    /// @param _token the token address
    /// @param qty the qty of items to pay
    function payServiceWithPrice(
        bytes32 _projectId,
        bytes32 _serviceId, 
        address _token,
        uint256 qty,
        uint256 price
    ) public payable {
        IPayments(payments).payService{value: price}(
            _projectId,
            _token,
            _serviceId,
            qty
        );
    }
    receive() external payable {}
}