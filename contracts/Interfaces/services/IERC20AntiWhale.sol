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
    error TokenAlreadyActiveOnAntiWhale();
    ///
    /// @param _to the address to check
    /// @param _amount the amount to check
    function isWhaleDetected(
        address _to,
        uint256 _amount
    ) external returns (bool);
    ///
    /// @param _to the address to register
    function registerBlockTimeStamp(address _to) external;
    ///
    /// @param projectId the project id
    /// @param _address the token address to register
    /// @param _options the options as Options struct
    function setCanUseAntiWhale(
        bytes32 projectId,
        address _address,
        Options memory _options
    ) external payable;
    ///
    /// @param _address the token address
    /// @param _maxAmountPerTrade the maximum amount per trade
    function setMaxAmountPerTrade(
        address _address,
        uint256 _maxAmountPerTrade
    ) external;
    ///
    /// @param _address the token address
    /// @param _maxAmountTotal the maximum amount total accumulated by the trader
    function setMaxAmountTotal(
        address _address,
        uint256 _maxAmountTotal
    ) external;
    ///
    /// @param _address the token address
    /// @param _timeLimitPerTrade the time limit per trade
    function setTimeLimitPerTrade(
        address _address,
        uint256 _timeLimitPerTrade
    ) external;
    ///
    /// @param _tokenAddress the token address
    /// @param _activePeriod the active period of the options to be applied
    function setActivePeriod(
        address _tokenAddress,
        uint256 _activePeriod
    ) external;
    /// Set the exempt status of a trader
    /// @param _tokenAddress the token address
    /// @param _traderAddress the trader address
    /// @param _exempt the exempt status
    function setExempt(
        address _tokenAddress,
        address _traderAddress,
        bool _exempt
    ) external;
    /// Helper function to check if the trader is exempt
    /// @param _tokenAddress the token address
    /// @param _traderAddress the trader address
    function isExempt(
        address _tokenAddress,
        address _traderAddress
    ) external returns (bool);
    /// Set the active status of the token address
    /// @param _tokenAddress the token address
    function isActive(address _tokenAddress) external returns (bool);
    /// Get if the token address can use the AntiWhale
    /// @param _tokenAddress the address to check
    function canUse(address _tokenAddress) external returns (bool);
    /// Get the options of the token address
    /// @param _tokenAddress the address to check
    function getOptions(
        address _tokenAddress
    ) external view returns (Options memory);
}
