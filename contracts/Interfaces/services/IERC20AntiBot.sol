// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* IERC20AntiBot interface 
*/
/// @title ERC20AntiBot
/// @author Smithii

interface IERC20AntiBot {
    /// errors
    error TokenNotActiveOnAntiBot();
    /// 
    /// @param _token the token address
    /// @param _from the address to check
    function isBotDetected(address _token, address _from) external returns(bool);
    /// Registers the block number of the receiver
    /// @param _token the token address
    /// @param _to the address to register
    function registerBlock(address _token, address _to) external;
    /// Check if the address is allowed to use the Antibot from an AuthorizedOperator
    /// @param _address the address to check
    /// @param _allowed if the address is allowed
    function setCanUseAntiBot(address _address, bool _allowed) external;
    /// Registers and pay for a token address to use the Antibot
    /// @param projectId the project id
    /// @param _tokenAddress the address to register
    function registerCanUseAntiBotAndPay(bytes32 projectId, address _tokenAddress) external payable;
    /// Set the exempt status of a trader
    /// @param _tokenAddress the token address
    /// @param _traderAddress the trader address
    /// @param _exempt the exempt status
    function setExempt(address _tokenAddress, address _traderAddress, bool _exempt) external;
    /// helper function to check if the trader is exempt
    /// @param _tokenAddress the token address
    /// @param _traderAddress the trader address
    function isExempt(address _tokenAddress, address _traderAddress) external returns(bool);
    /// Check if the token address is registered to use the Antibot
    /// @param _address the address to check
    function isRegistered(address _address) external returns(bool);

}