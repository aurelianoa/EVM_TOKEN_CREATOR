// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title TransactionBatcher
/// @author Smithii

contract TransactionBatcher {

    ///errors
    error transactionFailed(bytes data, address target, uint value, bytes datas);

    ///events
    event TransactionSucceeded(address target, uint value, bytes data, uint blockNumber);

    function batchSend(
        address[] memory targets, 
        uint[] memory values, 
        bytes[] memory datas
        ) public payable {
        for (uint i = 0; i < targets.length; i++) {
            (bool success, bytes memory data) = targets[i].call{value: values[i]}(datas[i]);
            if (!success) revert transactionFailed(data, targets[i], values[i], datas[i]);
            emit TransactionSucceeded(targets[i], values[i], datas[i], block.number);
        }
    }
}