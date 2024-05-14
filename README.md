# Smithii Tools

This project contains the necesary Smart contracts to work with different tools such as:
- ERC20 Token Creation
- ERC20 Pool Creation
- ERC20 Token Airdop (Multisender)
- ERC20 Token Anti bot and Anti whale system

Install:
```shell
npm install
yarn install
```
Commands:
```shell
npx hardhat compile
npx hardhat test
npx hardhat help
```

## Marketplace
All this tools works wirh the smart contracts **Payments.sol** and **Indexer.sol** to register projects, services and contracts that can use the different services.

### Indexer Contract
`./contracts/marketplace/Indexer.sol`
This contract is responsible for registering projects where 1 project contains:
```shell
struct Project {
    address owner;
    Contract [] contracts;
}
```
This is necesary to track all the registered projects alongside with their respective smart contracts (ERC20/ERC721/ERC1155)

### Payments Contract
`./contracts/marketplace/Payments.sol` This contract receives and store payments from projects that are going to use a service. 
```shell
function payService(bytes32 _projectId, address _contract, bytes32 _serviceId, uint256 _qty)
```
**NOTE** A project and the respective contract needs to be registered at the `Indexer.sol` Contract first. Also the service should exists in the `Payments.sol` contract as well.


This diagram will explain an example flow of how the `ERC20TokenCreator.sol` will create a token using the `Indexer.sol` and the `Payments.sol`


![ERC20TokenCreator.sol using Indexer.sol and Payments.sol](/docs/assets/Smithii-marketplace.jpg)

