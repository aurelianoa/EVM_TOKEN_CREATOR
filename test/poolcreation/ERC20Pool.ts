import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    ERC20PoolFactory,
    Indexer,
    Payments,
    ERC20AntiBot,
    ERC20Template,
    ERC20Template__factory,
} from "../../typechain-types";

describe("ERC20 Pool", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let payments: Payments;
    let receiver: Signer;
    let receiver2: Signer;
    let taxReceiver: Signer;
    let factory: ERC20TokenFactory;
    let poolFacotry: ERC20PoolFactory;
    let indexer: Indexer;
    let tokenContract: ERC20Template;
    let antiBot: ERC20AntiBot;
    let ownerAddress: string;
    let antiBotAddress: string;
    let tokenCreatorAddress: string;
    let poolFactoryAddress: string;
    let taxReceiverAddress: string;
    let receiverAddress: string;
    let receiver2Address: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    let paymentsAdress: string;
    const random = "MyToken"
    const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
    const tokenName = "MyToken";
    const tokenSymbol = "MTK";
    const initialSupply = 1000000; /// 1.000.000 tokens
    const tax = 10; /// 10% tax
    const serviceName = "ERC20CreationFee";
    const antibotServiceName = "ERC20AntiBot";
    const poolServiceName = "ERC20PoolCreationFee";
});