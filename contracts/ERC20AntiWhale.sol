// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/*

                                                                                                    
                    &&&&&& &&&&&                                        &%                          
                     &&&&&&&&&&&&&&&                               && &&&&&&&&&&%                   
                     &&&&&&&      &&&&&                          #&&&&&&&&&&&&&                     
                     &&&&&  &&&&&&&   &&                      &&&&    &%  &&&&&&&                   
                        &&. &&&&&&&&&&                        &  %&&&&&&&  &&&&                     
                        &&&&  *&&&&&&&&&                       &&&&&&&&&  &&&&                      
                           .&&&   &&&&&&&&                   &&&&&&&&   &&&                         
                                    .&&&&&&&               &&&&&&&   &&&%                           
                                       &&&&&&             &&&&&&                                    
                                         &&&&&          /&&&&.                                      
                                           &&&&  %&&&  #&&&,                                        
                                   &&&&(     &&&&&&&&&&&&&                                          
                               &&&&&&&&&&&&&&&&&&&&&&&&&&&&   &&&&&&&&&&                            
                             &&&%        &&&&&&&&&&&&&&&&&&&&&&&&&     &&&                          
                            &&&    &&&*    &&&&&&&&&&&&&&&&&&&&&         &&*                        
                           &&&   .&&&&&&   &&&&&&&&&&&&&&&&&&&&   &&&&&   &&                        
                           &&&   #&&&&&&   &&&&&&&&&&&&&&&&&&&&&  &&&&&   &&                        
                            &&&    &&&&    &&&&&&&&&&&&&&&&&&&&&&  #&&   &&&                        
                             &&&         &&&&&&&&&&&&&&&&&&&&&&&&,     *&&&                         
                              (&&&&&&&&&&&&&&&&&&&&          &&&&&&&&&&&%                           
                                  &&&&&&&&&&&&&&&&&          &&&&&                                  
                                    &&&&&&&&&&&&&&&&&&    %&&&&&&&                                  
                                    &&&&&&&&&&&&&&&&&&&&&&&&&&&&&&#                                 
                                      &&&&&&&&&&&&&&&&&&&&&&&&&&&&                                  
                                           &&&&&&&&&&&&&&&&&&&&                                     

*/
/*
 * ERC20AntiWhale contract
 * This contract is used to control bad actors controlling large amounts of tokens
 */
/// @title ERC20AntiWhale
/// @author Smithii

import {IERC20AntiWhale} from "./interfaces/services/IERC20AntiWhale.sol";
import {Indexable} from "./utils/Indexable.sol";
import {Payable} from "./utils/Payable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract ERC20AntiWhale is IERC20AntiWhale, Indexable, Payable {
    /// mappings
    mapping(address => mapping(address => uint256)) private buyBlock;
    mapping(address => Options) private canUseAntiWhale;
    mapping(address => mapping(address => bool)) public exempts;

    constructor(
        address _indexer,
        address _payments,
        string memory _serviceId
    ) Indexable(_indexer) Payable(_payments, _serviceId) {}

    /// @inheritdoc IERC20AntiWhale
    function isWhaleDetected(
        address _to,
        uint256 _amount
    ) public view returns (bool) {
        if (isExempt(msg.sender, _to)) return false;

        bool isWhale = false;
        if (isActive(msg.sender)) {
            if (_amount > canUseAntiWhale[msg.sender].maxAmountPerTrade)
                isWhale = true;
            if (
                _amount + IERC20(msg.sender).balanceOf(_to) >
                canUseAntiWhale[msg.sender].maxAmountTotal
            ) isWhale = true;
            if (
                block.timestamp <
                buyBlock[msg.sender][_to] +
                    canUseAntiWhale[msg.sender].timeLimitPerTrade
            ) isWhale = true;
        }
        return isWhale;
    }
    /// @inheritdoc IERC20AntiWhale
    function registerBlockTimeStamp(address _to) external {
        if (isActive(msg.sender)) {
            buyBlock[msg.sender][_to] = block.timestamp;
        }
    }
    /// set a token address to be registered in the AntiWhale
    /// @param _address the address to check
    /// @param _options the options for anti whale
    function _setCanUseAntiWhale(
        address _address,
        Options memory _options
    ) internal {
        canUseAntiWhale[_address] = _options;
    }
    /// @inheritdoc IERC20AntiWhale
    function setCanUseAntiWhale(
        bytes32 projectId,
        address _tokenAddress,
        Options memory _options
    ) external payable onlyProjectOwner(_tokenAddress) {
        if (canUseAntiWhale[_tokenAddress].active)
            revert TokenAlreadyActiveOnAntiWhale();
        _options.active = true;
        _options.activePeriodStarted = block.timestamp;
        _setCanUseAntiWhale(_tokenAddress, _options);
        payService(projectId, _tokenAddress, 1);
    }
    /// @inheritdoc IERC20AntiWhale
    function setMaxAmountPerTrade(
        address _tokenAddress,
        uint256 _maxAmountPerTrade
    ) external onlyProjectOwner(_tokenAddress) {
        if (!canUseAntiWhale[_tokenAddress].active)
            revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_tokenAddress].maxAmountPerTrade = _maxAmountPerTrade;
    }
    /// @inheritdoc IERC20AntiWhale
    function setMaxAmountTotal(
        address _tokenAddress,
        uint256 _maxAmountTotal
    ) external onlyProjectOwner(_tokenAddress) {
        if (!canUseAntiWhale[_tokenAddress].active)
            revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_tokenAddress].maxAmountTotal = _maxAmountTotal;
    }
    /// @inheritdoc IERC20AntiWhale
    function setTimeLimitPerTrade(
        address _tokenAddress,
        uint256 _timeLimitPerTrade
    ) external onlyProjectOwner(_tokenAddress) {
        if (!canUseAntiWhale[_tokenAddress].active)
            revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_tokenAddress].timeLimitPerTrade = _timeLimitPerTrade;
    }
    /// @inheritdoc IERC20AntiWhale
    function setActivePeriod(
        address _tokenAddress,
        uint256 _activePeriod
    ) external onlyProjectOwner(_tokenAddress) {
        if (!canUseAntiWhale[_tokenAddress].active)
            revert TokenNotActiveOnAntiWhale();
        canUseAntiWhale[_tokenAddress].activePeriod = _activePeriod;
        canUseAntiWhale[_tokenAddress].activePeriodStarted = block.timestamp;
    }
    /// @inheritdoc IERC20AntiWhale
    function setExempt(
        address _tokenAddress,
        address _traderAddress,
        bool _exempt
    ) external onlyProjectOwner(_tokenAddress) {
        if (!canUseAntiWhale[_tokenAddress].active)
            revert TokenNotActiveOnAntiWhale();
        exempts[_tokenAddress][_traderAddress] = _exempt;
    }
    /// @inheritdoc IERC20AntiWhale
    function isExempt(
        address _tokenAddress,
        address _traderAddress
    ) public view returns (bool) {
        return exempts[_tokenAddress][_traderAddress];
    }
    /// @inheritdoc IERC20AntiWhale
    function isActive(address _tokenAddress) public view returns (bool) {
        if (!canUseAntiWhale[_tokenAddress].active) return false;
        return
            block.timestamp <
            canUseAntiWhale[_tokenAddress].activePeriodStarted +
                canUseAntiWhale[_tokenAddress].activePeriod;
    }
    /// @inheritdoc IERC20AntiWhale
    function canUse(address _tokenAddress) public view returns (bool) {
        return canUseAntiWhale[_tokenAddress].active;
    }
    /// @inheritdoc IERC20AntiWhale
    function getOptions(
        address _tokenAddress
    ) public view returns (Options memory) {
        if (!canUseAntiWhale[_tokenAddress].active)
            revert TokenNotActiveOnAntiWhale();
        return canUseAntiWhale[_tokenAddress];
    }
}
