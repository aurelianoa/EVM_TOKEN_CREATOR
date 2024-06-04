// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title Secured
/// @author Smithii

import { IERC20AntiBot } from "../interfaces/services/IERC20AntiBot.sol";

/// errors
error BotDetected();

abstract contract Secured {
    address public antiBot = address(0);
    constructor(address _antiBot) {
        antiBot = _antiBot;
    }
    modifier noBots(address _from) {
        if(IERC20AntiBot(antiBot).isBotDetected(address(this), _from)) 
            revert BotDetected();
        _;
    }
    /// Registers the block number of the receiver
    /// @param _to the address to register
    function registerBlock(address _to) internal {
        IERC20AntiBot(antiBot).registerBlock(address(this), _to);
    }
}