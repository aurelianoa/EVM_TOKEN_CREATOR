// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title Whale Detector
/// @author Smithii

import { IERC20AntiWhale } from "../interfaces/services/IERC20AntiWhale.sol";

error WhaleDetected();

abstract contract Shallowed {
    address public antiWhale = address(0);
    constructor(address _antiWhale) {
        antiWhale = _antiWhale;
    }
    modifier noWhales(address _from, uint256 _amount) {
        IERC20AntiWhale(antiWhale).isWhaleDetected(address(this), _from, _amount);
        _;
    }
    /// Registers the block number of the receiver
    /// @param _to the address to register
    function registerBlockTimeStamp(address _to) public {
        IERC20AntiWhale(antiWhale).registerBlockTimeStamp(address(this), _to);
    }
}