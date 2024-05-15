// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* IERC20AntiWhale interface 
*/
/// @title IERC20AntiWhale
/// @author Smithii

interface IERC20AntiWhale {

    struct Options {
        uint256 maxAmountPerTrade;
        uint256 maxAmountTotal; /// require to get the traders balance
        uint256 timeLimitPerTrade;
        uint256 activePeriod;
        uint256 activePeriodStarted;
        bool active;
    }
    /// errors
    error TokenNotActiveOnAntiWhale();    

    /// 
    /// @param _token the token address
    /// @param _from the address to check
    /// @param _amount the amount to check
    function isWhaleDetected(address _token, address _from, uint256 _amount) external returns(bool);
    /// 
    /// @param _token the token address
    /// @param _to the address to register
    function registerBlockTimeStamp(address _token, address _to) external;
    /// 
    /// @param _address the address to check
    /// @param _options the options for anti whale
    function setCanUseAntiWhale(address _address, Options memory _options) external;
    /// 
    /// @param projectId the project id
    /// @param _address the token address to register
    /// @param _options the options as Options struct
    function registerCanUseAntiWhaleAndPay(bytes32 projectId, address _address, Options memory _options) external payable;
    /// 
    /// @param _address the token address
    /// @param _maxAmountPerTrade the maximum amount per trade
    function setMaxAmountPerTrade(address _address, uint256 _maxAmountPerTrade) external;
    /// 
    /// @param _address the token address
    /// @param _maxAmountTotal the maximum amount total accumulated by the trader
    function setMaxAmountTotal(address _address, uint256 _maxAmountTotal) external;
    /// 
    /// @param _address the token address
    /// @param _timeLimitPerTrade the time limit per trade
    function setTimeLimitPerTrade(address _address, uint256 _timeLimitPerTrade) external;
    /// 
    /// @param _address the token address
    /// @param _activePeriod the active period ofthe options to be applied
    function setActivePeriod(address _address, uint256 _activePeriod) external;
    /// 
    /// @param _token the token address
    /// @param _address the trader address
    /// @param _exempt the exempt status
    function setExtempt(address _token, address _address, bool _exempt) external;
    /// 
    /// @param _address the token address
    function isActive(address _address) external returns(bool);

}