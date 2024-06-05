// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;
/*
* ERC20AntiBot contract 
* This contract is used to control bad actors using bots on trades
*/
/// @title ERC20AntiBot
/// @author Smithii

import { IERC20AntiBot } from "./interfaces/services/IERC20AntiBot.sol";
import { Authorized } from "@privylabs/authorized/contracts/Authorized.sol";
import { Indexable } from "./utils/Indexable.sol";
import { Payable } from "./utils/Payable.sol";


contract ERC20AntiBot is IERC20AntiBot, Payable, Indexable, Authorized {
    constructor(
        address _indexer,
        address _payments,
        string memory _serviceId
    ) Indexable(_indexer) Payable(_payments, _serviceId) {}

    /// mappings
    mapping(address => mapping (address => uint256)) private buyBlock;
    mapping(address => bool) private canUseAntiBot;
    mapping(address => mapping(address => bool)) public exempts;

    modifier onlyProjectOwner(address _address) {
        if(getProjectAddressOwner(_address) != msg.sender) revert NotPtojectOwner();
        _;
    }

    /// @inheritdoc IERC20AntiBot
    function isBotDetected(address _from) public view returns(bool) {
        if(isExempt(msg.sender, _from)) return false;

        if (isRegistered(msg.sender)) {
            return (buyBlock[msg.sender][_from] == block.number);
        }
        return false;
    }
    /// @inheritdoc IERC20AntiBot
    function registerBlock(address _to) external {
        if (isRegistered(msg.sender)) {
            buyBlock[msg.sender][_to] = block.number;
        }
    }
    /// set a token address to be registered in the AntiBot 
    /// @param _tokenAddress the address to check
    /// @param _allowed the allowed status
    function _setCanUseAntiBot(address _tokenAddress, bool _allowed) internal {
        canUseAntiBot[_tokenAddress] = _allowed;
    }
    /// @inheritdoc IERC20AntiBot
    function setCanUseAntiBot(address _address, bool _allowed) external onlyAuthorizedOperator {
        _setCanUseAntiBot(_address, _allowed);
    }
    /// @inheritdoc IERC20AntiBot
    function registerCanUseAntiBotAndPay(bytes32 projectId, address _tokenAddress) external payable onlyProjectOwner(_tokenAddress) {
        _setCanUseAntiBot(_tokenAddress, true);
        payService(projectId, _tokenAddress, 1);
    }
    /// @inheritdoc IERC20AntiBot
    function setExempt(address _tokenAddress, address _traderAddress, bool _exempt) external onlyProjectOwner(_tokenAddress) {
        if(!canUseAntiBot[_tokenAddress]) revert TokenNotActiveOnAntiBot();
        exempts[_tokenAddress][_traderAddress] = _exempt;
    }
    /// @inheritdoc IERC20AntiBot
    function isExempt(address _tokenAddress, address _traderAddress) public view returns(bool) {
        return exempts[_tokenAddress][_traderAddress];
    }
    /// @inheritdoc IERC20AntiBot
    function isRegistered(address _address) public view returns(bool) {
        return canUseAntiBot[_address];
    }

}