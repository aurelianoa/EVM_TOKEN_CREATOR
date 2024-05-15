// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* ERC20AntiWhale contract 
* This contract is used to control bad actors controlling large amounts of tokens
*/
/// @title ERC20AntiWhale
/// @author Smithii

import { IERC20AntiWhale } from "./interfaces/services/IERC20AntiWhale.sol";
import { Indexable } from "./utils/Indexable.sol";
import { Payable } from "./utils/Payable.sol";
import { Authorized } from "@privylabs/authorized/contracts/Authorized.sol";
import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract ERC20AntiWhale is IERC20AntiWhale, Authorized, Indexable, Payable {

    /// mappings
    mapping(address => uint256) private buyBlock;
    mapping(address => Options) private canUseAntiWhale;
    mapping(address => mapping(address => bool)) public isExempt;

    constructor(
        address _indexer,
        address _payments,
        string memory _serviceId
    ) Indexable(_indexer) Payable(_payments, _serviceId) {}

    modifier onlyProjectOwner(address _address) {
        if(getProjectAddressOwner(_address) != msg.sender) revert NotPtojectOwner();
        _;
    }

    /// @inheritdoc IERC20AntiWhale
    function isWhaleDetected(address _token, address _from, uint256 _amount) public view returns(bool) {
        if(isExempt[_from][_token]) return false;

        bool isWhale = false;
        if (isActive(_token)) {
            if(_amount > canUseAntiWhale[_token].maxAmountPerTrade) isWhale = true;
            if(_amount + IERC20(_token).balanceOf(_from) > canUseAntiWhale[_token].maxAmountTotal) isWhale = true;
            if(block.timestamp < buyBlock[_from] + canUseAntiWhale[_token].timeLimitPerTrade) isWhale = true;
        }
        return isWhale;
    }
    /// @inheritdoc IERC20AntiWhale
    function registerBlockTimeStamp(address _token, address _to) public {
        if (isActive(_token)){
            buyBlock[_to] = block.timestamp;
        }
    }
    /// set a token address to be registered in the AntiWhale
    /// @param _address the address to check
    /// @param _options the options for anti whale
    function _setCanUseAntiWhale(address _address, Options memory _options) internal {
        canUseAntiWhale[_address] = _options;
    }
    /// @inheritdoc IERC20AntiWhale
    function setCanUseAntiWhale(address _address, Options memory _options) external onlyAuthorizedOperator {
        _setCanUseAntiWhale(_address, _options);
    }
    /// @inheritdoc IERC20AntiWhale
    function registerCanUseAntiWhaleAndPay(bytes32 projectId, address _address, Options memory _options) external payable onlyProjectOwner(_address) {
        _options.active = true;
        _options.activePeriodStarted = block.timestamp;
        _setCanUseAntiWhale(_address, _options);
        payService(projectId, _address, 1);
    }
    /// @inheritdoc IERC20AntiWhale
    function setMaxAmountPerTrade(address _address, uint256 _maxAmountPerTrade) external onlyProjectOwner(_address) {
        if(!canUseAntiWhale[_address].active) revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_address].maxAmountPerTrade = _maxAmountPerTrade;
    }
    /// @inheritdoc IERC20AntiWhale
    function setMaxAmountTotal(address _address, uint256 _maxAmountTotal) external onlyProjectOwner(_address) {
        if(!canUseAntiWhale[_address].active) revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_address].maxAmountTotal = _maxAmountTotal;
    }
    /// @inheritdoc IERC20AntiWhale
    function setTimeLimitPerTrade(address _address, uint256 _timeLimitPerTrade) external onlyProjectOwner(_address) {
        if(!canUseAntiWhale[_address].active) revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_address].timeLimitPerTrade = _timeLimitPerTrade;
    }
    /// @inheritdoc IERC20AntiWhale
    function setActivePeriod(address _address, uint256 _activePeriod) external onlyProjectOwner(_address) {
        if(getProjectAddressOwner(_address) != msg.sender) revert NotPtojectOwner();
        if(!canUseAntiWhale[_address].active) revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_address].activePeriod = _activePeriod;
        canUseAntiWhale[_address].activePeriodStarted = block.timestamp;
    }
    /// @inheritdoc IERC20AntiWhale
    function setExtempt(address _token, address _address, bool _exempt) external onlyProjectOwner(_address) {
        if(!canUseAntiWhale[_address].active) revert TokenNotActiveOnAntiWhale();
        isExempt[_address][_token] = _exempt;
    }
    /// @inheritdoc IERC20AntiWhale
    function isActive(address _address) public view returns(bool) {
        if(!canUseAntiWhale[_address].active) return false;
        return block.timestamp < canUseAntiWhale[_address].activePeriodStarted + canUseAntiWhale[_address].activePeriod;
    }
}