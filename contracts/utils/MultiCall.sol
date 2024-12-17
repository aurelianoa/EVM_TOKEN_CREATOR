// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

error transactionFailed(bytes data);
contract MultiCall {
    function multiCall(address[] calldata targets, bytes[] calldata data)
        external
        view
        returns (bytes[] memory)
    {
        require(targets.length == data.length, "target length != data length");

        bytes[] memory results = new bytes[](data.length);

        for (uint256 i; i < targets.length; i++) {
            (bool success, bytes memory result) = targets[i].staticcall(data[i]);
            if(!success) revert transactionFailed(result);
            results[i] = result;
        }

        return results;
    }
}