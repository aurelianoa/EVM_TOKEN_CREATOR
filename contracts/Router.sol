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

interface IERC20Token{
    function distributeOnce(address[] memory accounts, uint256[] memory amounts) external;
    function transferOwnership(address newOwner) external;
}

contract Router {
  /// @notice The address of the ERC20AntiBot contract
  address public payments;
  address public indexer;

  struct TokenInfo{
    string tokenType;
    string name;
    string symbol;
    address owner;
    bytes32 projectId;
    bool activeAntibot;
    IERC20AntiWhale.Options antiWhaleOptions;
  }

  /// mappings
  mapping(bytes32 => address) public services;
  mapping(bytes32 => address) public projectIndex;
  constructor(
    address _indexer,
    address _payments,
    address[] memory contracts,
    bytes32[] memory servicesId
      
  ) {
      require(contracts.length == servicesId.length, "Router: Invalid contracts length");
      for(uint8 i = 0; i < servicesId.length; i++){
          services[servicesId[i]] = contracts[i];
      }
      indexer = _indexer;
      payments = _payments;
  }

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

  function getProjectInfoByIndex(
    bytes32 _projectId
  )public returns (address, IIndexer.Contract[] memory) {
    (address owner, IIndexer.Contract[] memory contracts ) = 
    IIndexer(indexer).getProjectInfoByIndex(_projectId);
    if(owner == address(this)) {
      return (projectIndex[_projectId], contracts);
    } else {
      return (owner, contracts);
    }
  }

  function getTokenInfo(
    address _tokenAddress,
    bytes32 _projectId,
    string memory _antiBotServiceId,
    string memory _antWhaleServiceId
  ) public returns (TokenInfo memory) {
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

}