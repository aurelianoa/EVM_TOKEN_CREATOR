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
 * Router contract
 * This contract is used to route transactions to the correct contract
 */
/// @title Router
/// @author Smithii
import {IERC20AntiBot} from "./interfaces/services/IERC20AntiBot.sol";
import {IERC20AntiWhale} from "./interfaces/services/IERC20AntiWhale.sol";
import {IERC20Tokenfactory} from "./interfaces/services/IERC20Tokenfactory.sol";
import {IERC20PoolFactoryV2} from "./interfaces/services/IERC20PoolFactoryV2.sol";
import {IERC20TokenMultisender} from "./interfaces/services/IERC20TokenMultisender.sol";
import {IIndexer} from "./interfaces/marketplace/IIndexer.sol";
import {IPayments} from "./interfaces/marketplace/IPayments.sol";
import {Payments} from "./marketplace/Payments.sol";
import {Create2} from "@openzeppelin/contracts/utils/Create2.sol";
import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import { TransferHelper } from "@uniswap/lib/contracts/libraries/TransferHelper.sol";
import { IUniswapV2Router02 } from "@uniswap/v2-periphery/contracts/interfaces/IUniswapV2Router02.sol";
import {IRouter} from "./interfaces/services/IRouter.sol";

interface IERC20Token {
    function distributeOnce(address[] memory accounts, uint256[] memory amounts) external;
    function transferOwnership(address newOwner) external;
}

contract Router is IRouter {
  /// @notice The address of the ERC20AntiBot contract
  address public payments;
  address public indexer;
  /// mappings
  mapping(bytes32 => address) public services;
  mapping(bytes32 => address) public projectIndex;
  constructor(
    address _indexer,
    address _payments,
    address[] memory contracts,
    bytes32[] memory servicesId
      
  ) {
      require(contracts.length == servicesId.length, "Router: Invalid length");
      for(uint8 i = 0; i < servicesId.length; i++){
          services[servicesId[i]] = contracts[i];
      }
      indexer = _indexer;
      payments = _payments;
  }
  /// @inheritdoc IRouter
  function getServiceInfo( string memory _serviceId) public view returns (
    address serviceAddress,
    IPayments.Service memory
    ){
      bytes32 serviceId = keccak256(abi.encodePacked(_serviceId));
      (, uint256 pricePerItem, bool active) = Payments(payments).services(serviceId);
      IPayments.Service memory service = IPayments.Service(
          serviceId,
          pricePerItem,
          active
      );
      return (services[serviceId], service);
  }
  /// @inheritdoc IRouter
  function getTokenInfo(
    address _tokenAddress,
    bytes32 _projectId,
    string memory _antiBotServiceId,
    string memory _antWhaleServiceId
  ) public view returns (TokenInfo memory) {
    (address owner, IIndexer.Contract[] memory contracts) = getProjectInfoByIndex(_projectId);
    IIndexer.Contract memory tokenContract;
    bool found = false;
    for(uint8 i = 0; i < contracts.length; i++) {
      if(contracts[i].contractAddress == _tokenAddress) {
        tokenContract = contracts[i];
        found = true;
        break;
      }
    }
    
    if(!found) revert("Token contract no found");
    TokenInfo memory token;
    token.tokenType = tokenContract.contracType;
    token.name = tokenContract.name;
    token.symbol = tokenContract.symbol;
    token.owner = owner;
    token.projectId = _projectId;
    bytes32 antiBotServiceId = keccak256(abi.encodePacked(_antiBotServiceId));
    address antiBotAddress = services[antiBotServiceId];
    token.activeAntibot =  IERC20AntiBot(antiBotAddress).isActive(_tokenAddress);
    bytes32 antiWhaleServiceId = keccak256(abi.encodePacked(_antWhaleServiceId));
    address antiWhaleAddress = services[antiWhaleServiceId];
    token.antiWhaleOptions = IERC20AntiWhale(antiWhaleAddress).getOptions(_tokenAddress);
    
    return token;
  }
  /// @inheritdoc IRouter
  function getProjectInfoByIndex(
    bytes32 _projectId
  )public view returns (address, IIndexer.Contract[] memory) {
    (address owner, IIndexer.Contract[] memory contracts ) = 
    IIndexer(indexer).getProjectInfoByIndex(_projectId);
    if(owner == address(this)) {
      return (projectIndex[_projectId], contracts);
    } else {
      return (owner, contracts);
    }
  }
  /// @inheritdoc IRouter
  function createToken(
      bytes32 _projectId,
      address tokenContract,
      bool distribute,
      string memory _tokenFactoryServiceId,
      string memory _antiBotServiceId,
      string memory _antWhaleServiceId,
      IERC20Tokenfactory.TokenOptions memory TokenOptions,
      bool _setAntiBot,
      IERC20AntiWhale.Options memory _antiWhaleOptions
  ) external payable {
      (address tokenFactoryAddress, Payments.Service memory tokenService) = getServiceInfo(_tokenFactoryServiceId);

      if(distribute) {
        IERC20Tokenfactory(tokenFactoryAddress).deployContract{value: tokenService.pricePerItem }(
          _projectId,
          TokenOptions._byteCode,
          TokenOptions._type,
          TokenOptions._name,
          TokenOptions._symbol,
          TokenOptions._accounts,
          TokenOptions._amounts
        );
      } else {
        IERC20Tokenfactory(tokenFactoryAddress).deployContract{value: tokenService.pricePerItem }(
          _projectId,
          TokenOptions._byteCode,
          TokenOptions._type,
          TokenOptions._name,
          TokenOptions._symbol
        );
        uint256 balance = ERC20(tokenContract).balanceOf(address(this));
        ERC20(tokenContract).transfer(msg.sender, balance);
      }
      
      if(_setAntiBot){
          (address antiBotAddress, Payments.Service memory antiBotService) = getServiceInfo(_antiBotServiceId);
          IERC20AntiBot(antiBotAddress).setCanUseAntiBot{value: antiBotService.pricePerItem }(
              _projectId,
              tokenContract
          );
      }
      if(_antiWhaleOptions.active) {
        (address antiWhaleAddress, Payments.Service memory antiWhaleService) = getServiceInfo(_antWhaleServiceId);
        IERC20AntiWhale(antiWhaleAddress).setCanUseAntiWhale{value: antiWhaleService.pricePerItem }(
            _projectId,
            tokenContract,
            _antiWhaleOptions
        );
      }
      projectIndex[_projectId] = msg.sender;
      IERC20Token(tokenContract).transferOwnership(msg.sender);   
  }
  /// @inheritdoc IRouter
  function createPool(
    bytes32 _proyectId,
    string memory _poolFactoryServiceId,
    string memory _antiBotServiceId,
    string memory _antWhaleServiceId,
    PoolInfo memory poolInfo,
    bool nativeToken,
    address _router
  ) external payable {
    IUniswapV2Router02 router = IUniswapV2Router02(_router);
    (address poolFactoryAddress, Payments.Service memory poolService) = getServiceInfo(_poolFactoryServiceId);
    (address antiBotAddress, ) = getServiceInfo(_antiBotServiceId);
    (address antiWhaleAddress, ) = getServiceInfo(_antWhaleServiceId);
    
    address calculatedPoolAddress = IERC20PoolFactoryV2(poolFactoryAddress).pairFor(
      poolInfo._tokenA,
      nativeToken ? router.WETH():poolInfo._tokenB
    );
    (bool approval, ) = address(poolInfo._tokenA).delegatecall(
      abi.encodeWithSignature(
        "approve(address,uint256)",
        address(this),
        poolInfo._amountADesired
    ));
    require(approval, "approval failed");
    if(!nativeToken) {
      (bool approval2, ) = address(poolInfo._tokenB).delegatecall(
        abi.encodeWithSignature(
          "approve(address,uint256)",
          address(this),
          poolInfo._amountBDesired
      ));
      require(approval2, "approval2 failed");
    }
    /// transfer the tokens to the contract
    TransferHelper.safeTransferFrom(poolInfo._tokenA, msg.sender, address(this), poolInfo._amountADesired);
    TransferHelper.safeTransferFrom(poolInfo._tokenB, msg.sender, address(this), poolInfo._amountBDesired);
    TransferHelper.safeApprove(poolInfo._tokenA, address(poolFactoryAddress), poolInfo._amountADesired);
    TransferHelper.safeApprove(poolInfo._tokenB, address(poolFactoryAddress), poolInfo._amountBDesired);
    /// check if antibot is active
    bool isAntibotActive = IERC20AntiBot(antiBotAddress).isActive(poolInfo._tokenA);
    if(isAntibotActive) {
      IERC20AntiBot(antiBotAddress).setExempt(
        poolInfo._tokenA,
        calculatedPoolAddress,
        true
      );
    }
    bool isAntiWhaleActive = IERC20AntiWhale(antiWhaleAddress).isActive(poolInfo._tokenA);
    if(isAntiWhaleActive) {
      IERC20AntiWhale(antiWhaleAddress).setExempt(
        poolInfo._tokenA,
        calculatedPoolAddress,
        true
      );
    }
    /// set the pool address as not taxable 
    (bool setNotTaxableResult, ) = address(poolInfo._tokenA).delegatecall(
      abi.encodeWithSignature(
        "setNotTaxable(address,bool)",
        calculatedPoolAddress,
        true
    ));
    require(setNotTaxableResult, "setNotTaxable failed");
    if(nativeToken) {
      IERC20PoolFactoryV2(poolFactoryAddress).createPoolWithNativetoken{value: msg.value}(
        poolInfo._tokenA,
        poolInfo._amountADesired,
        poolInfo._amountAMin,
        poolInfo._amountBDesired,
        poolInfo._amountBMin,
        poolInfo._to,
        poolInfo._deadline,
        _proyectId
      );
    } else {
      IERC20PoolFactoryV2(poolFactoryAddress).createPool{value: poolService.pricePerItem}(
        poolInfo._tokenA,
        poolInfo._tokenB,
        poolInfo._amountADesired,
        poolInfo._amountBDesired,
        poolInfo._amountAMin,
        poolInfo._amountBMin,
        poolInfo._to,
        poolInfo._deadline,
        _proyectId
      );
    }

  }
  /// @inheritdoc IRouter
  function AntiBot(
    AntiBotInfo memory _antiBot
  ) external payable {
    bytes32 action = keccak256(abi.encodePacked((_antiBot._action)));
    bytes32 setCanUseAntiBot = keccak256(abi.encodePacked("setCanUseAntiBot"));
    bytes32 setActive = keccak256(abi.encodePacked("setActive"));

    (address antiBotAddress, Payments.Service memory antiBotService) = getServiceInfo(_antiBot._antiBotServiceName);
    (address owner, ) = IIndexer(indexer).getProjectInfoByIndex(_antiBot._projectId);
    bool _isOwner = msg.sender == owner;

    if(action == setCanUseAntiBot) {
      require(antiBotService.pricePerItem == msg.value, "Invalid payment amount");
      if(_isOwner) {
        (bool success, ) = address(antiBotAddress).delegatecall(
          abi.encodeWithSignature('setCanUseAntiBot(bytes32,address)',_antiBot._projectId, _antiBot._tokenAddress)
        );
      require(success, "Antibot.setCanUseAntiBot.delegatecall failed");
      } else {
        IERC20AntiBot(antiBotAddress).setCanUseAntiBot{value: antiBotService.pricePerItem }(
          _antiBot._projectId,
          _antiBot._tokenAddress
        );
      }
    } else if(action == setActive) {
      if(_isOwner) {
      (bool success, ) = address(antiBotAddress).delegatecall(
        abi.encodeWithSignature('setActive(address, bool)',_antiBot._projectId, _antiBot._tokenAddress)
      );
      require(success, "Antibot.setActive.delegatecall failed");
      } else {
        IERC20AntiBot(antiBotAddress).setActive(
          _antiBot._tokenAddress,
          _antiBot._setAntiBot
        );
      }
    } else {
      revert("Invalid action");
    }
  }
  /// @inheritdoc IRouter
  function AntiWhale(
    AntiWhaleInfo memory _antiWhale
  ) external payable {
    bytes32 action = keccak256(abi.encodePacked((_antiWhale._action)));
    bytes32 setCanUseAntiWhale = keccak256(abi.encodePacked("setCanUseWhale"));
    bytes32 setMaxAmountPerTrade = keccak256(abi.encodePacked("setMaxAmountPerTrade"));
    bytes32 setMaxAmountTotal = keccak256(abi.encodePacked("setMaxAmountTotal"));
    bytes32 setTimeLimitPerTrade = keccak256(abi.encodePacked("setTimeLimitPerTrade"));
    bytes32 setActivePeriod = keccak256(abi.encodePacked("setActivePeriod"));
    bytes32 setExempt = keccak256(abi.encodePacked("setExempt"));

    (address antiWhaleAddress, Payments.Service memory antiWhaleService) = getServiceInfo(_antiWhale._antiWhaleServiceName);
    (address owner, ) = IIndexer(indexer).getProjectInfoByIndex(_antiWhale._projectId);
    bool _isOwner = msg.sender == owner;

    if(action == setCanUseAntiWhale) {
      require(antiWhaleService.pricePerItem == msg.value, "Invalid payment amount");
      if(_isOwner) {
        (bool success, ) = address(antiWhaleAddress).delegatecall(
          abi.encodeWithSignature(
            'setCanUseAntiWhale(bytes32,address,(uint256,uint256,uint256,uint256,uint256,bool))',
            _antiWhale._projectId,
            _antiWhale._tokenAddress,
            _antiWhale._AntiWhaleOptions
        ));
        require(success, "AntiWhale.setCanUseAntiWhale.delegatecall failed");
      } else {
        IERC20AntiWhale(antiWhaleAddress).setCanUseAntiWhale{value: antiWhaleService.pricePerItem }(
          _antiWhale._projectId,
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions
        );
      }
    } else if(action == setMaxAmountPerTrade) {
      if(_isOwner) {
        (bool success, ) = address(antiWhaleAddress).delegatecall(
          abi.encodeWithSignature('setMaxAmountPerTrade(address,uint256)',
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.maxAmountPerTrade
        ));
        require(success, "AntiWhale.setMaxAmountPerTrade.delegatecall failed");
      } else {
        IERC20AntiWhale(antiWhaleAddress).setMaxAmountPerTrade(
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.maxAmountPerTrade
        );
      }
    } else if(action == setMaxAmountTotal) {
      if(_isOwner) {
        (bool success, ) = address(antiWhaleAddress).delegatecall(
          abi.encodeWithSignature('setMaxAmountTotal(address,uint256)',
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.maxAmountTotal
        ));
        require(success, "AntiWhale.setMaxAmountTotal.delegatecall failed");
      } else {
        IERC20AntiWhale(antiWhaleAddress).setMaxAmountPerTrade(
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.maxAmountTotal
        );
      }
    } else if(action == setTimeLimitPerTrade) {
      if(_isOwner) {
        (bool success, ) = address(antiWhaleAddress).delegatecall(
          abi.encodeWithSignature('setTimeLimitPerTrade(address,uint256)',
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.timeLimitPerTrade
        ));
        require(success, "AntiWhale.setTimeLimitPerTrade.delegatecall failed");
      } else {
        IERC20AntiWhale(antiWhaleAddress).setTimeLimitPerTrade(
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.timeLimitPerTrade
        );
      }
    } else if(action == setActivePeriod) {
      if(_isOwner) {
        (bool success, ) = address(antiWhaleAddress).delegatecall(
          abi.encodeWithSignature('setActivePeriod(address,uint256)',
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.activePeriod
        ));
        require(success, "AntiWhale.setActivePeriod.delegatecall failed");
      } else {
        IERC20AntiWhale(antiWhaleAddress).setActivePeriod(
          _antiWhale._tokenAddress,
          _antiWhale._AntiWhaleOptions.activePeriod
        );
      }
    } else if(action == setExempt) {
      if(_isOwner) {
        (bool success, ) = address(antiWhaleAddress).delegatecall(
          abi.encodeWithSignature('setExempt(address,addres, bool)',
          _antiWhale._tokenAddress,
          _antiWhale._traderAddress,
          _antiWhale._exempt
        ));
        require(success, "AntiWhale.setExempt.delegatecall failed");
      } else {
        IERC20AntiWhale(antiWhaleAddress).setExempt(
          _antiWhale._tokenAddress,
          _antiWhale._traderAddress,
          _antiWhale._exempt
        );
      }
    } else {
      revert("Invalid action");
    }
  }
}