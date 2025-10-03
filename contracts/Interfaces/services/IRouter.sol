// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
 * IRouter interface
 */
/// @title IRouter
/// @author Smithii
import {IERC20AntiWhale} from "./IERC20AntiWhale.sol";
import {IERC20Tokenfactory} from "./IERC20Tokenfactory.sol";
import {IPayments} from "../marketplace/IPayments.sol";
import {IIndexer} from "../marketplace/IIndexer.sol";
interface IRouter {

  struct TokenInfo{
    string tokenType;
    string name;
    string symbol;
    address owner;
    bytes32 projectId;
    bool activeAntibot;
    IERC20AntiWhale.Options antiWhaleOptions;
  }

  struct AntiBotInfo {
    string _antiBotServiceName;
    bytes32 _antiBotServiceId;
    bytes32 _projectId;
    address _tokenAddress;
    bool _setAntiBot;
    string _action;
  }

  struct AntiWhaleInfo {
    string _antiWhaleServiceName;
    bytes32 _antiWhaleServiceId;
    bytes32 _projectId;
    address _tokenAddress;
    IERC20AntiWhale.Options _AntiWhaleOptions;
    address _traderAddress;
    bool _exempt;
    string _action;
  }

  struct PoolInfo {
    address _tokenA;
    address _tokenB;
    uint256 _amountADesired;
    uint256 _amountBDesired;
    uint256 _amountAMin;
    uint256 _amountBMin;
    address _to;
    uint256 _deadline;
  }
  /// @dev This function is used to get the service address and service info 
  /// @param _serviceId string memory serviceId
  /// @return serviceAddress 
  /// @return serviceInfo IPayments.Service memory
  function getServiceInfo(
    string memory _serviceId
  ) external view returns (
    address serviceAddress,
    IPayments.Service memory
  );
  /// @dev This function is used to get the token info
  /// @param _tokenAddress address of the token
  /// @param _projectId bytes32 projectId
  /// @param _antiBotServiceId bytes32 antiBotServiceId
  /// @param _antWhaleServiceId bytes32 antiWhaleServiceId
  /// @return TokenInfo memory
  function getTokenInfo(
    address _tokenAddress,
    bytes32 _projectId,
    string memory _antiBotServiceId,
    string memory _antWhaleServiceId
  ) external view returns (
    TokenInfo memory
  );
  /// @dev get project Info by index from the Indexer
  /// @param _projectId bytes32 projectId
  /// @return address
  /// @return IIndexer.Contract[] memory
  function getProjectInfoByIndex(
    bytes32 _projectId
  ) external view returns (address, IIndexer.Contract[] memory);
  /// @dev This function is used to get the anti bot info
  /// @param _projectId bytes32 projectId
  /// @param distribute bool distribute token
  /// @param _tokenFactoryServiceId bytes32 tokenFactoryServiceId
  /// @param _antiBotServiceId bytes32 antiBotServiceId
  /// @param _antWhaleServiceId bytes32 antiWhaleServiceId
  /// @param TokenOptions IERC20Tokenfactory.TokenOptions memory
  /// @param _setAntiBot bool setAntiBot
  /// @param _antiWhaleOptions bool IERC20AntiWhale.Options memory
  function createTokenBundle(
      bytes32 _projectId,
      bool distribute,
      uint256 supply,
      address owner,
      string memory _tokenFactoryServiceId,
      string memory _antiBotServiceId,
      string memory _antWhaleServiceId,
      IERC20Tokenfactory.TokenOptions memory TokenOptions,
      bool _setAntiBot,
      IERC20AntiWhale.Options memory _antiWhaleOptions
  ) external payable;
  function createToken (
    bytes32 _projectId,
    bool distribute,
    uint256 supply,
    address tokenAddress,
    address owner,
    string memory _tokenFactoryServiceId,
    IERC20Tokenfactory.TokenOptions memory TokenOptions
  ) external payable;
  function setAntiBotDelegated(
    bytes32 _projectId,
    address _tokenAddress,
    address _antiBotAddress
  ) external payable;
  /// @dev Creates a pool and handles all the settings
  /// @param _proyectId bytes32 proyectId
  /// @param _poolFactoryServiceId bytes32 poolFactoryServiceId
  /// @param _antiBotServiceId bytes32 antiBotServiceId
  /// @param _antWhaleServiceId bytes32 antiWhaleServiceId
  /// @param poolInfo PoolInfo memory
  /// @param nativeToken bool nativeToken
  /// @param _router address router
  /*
  function createPool(
    bytes32 _proyectId,
    string memory _poolFactoryServiceId,
    string memory _antiBotServiceId,
    string memory _antWhaleServiceId,
    PoolInfo memory poolInfo,
    bool nativeToken,
    address _router
  ) external payable;
  */
  /// @dev This function is used to set the anti bot
  /// @param _antiBot AntiBotInfo memory
  /*
  function AntiBot(
    AntiBotInfo memory _antiBot
  ) external payable;
  */
  /// @dev This function is used to set the anti whale
  /// @param _antiWhale AntiWhaleInfo memory
  /*
  function AntiWhale(
    AntiWhaleInfo memory _antiWhale
  ) external payable;
  */
}