import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    Indexer,
    Payments,
    ERC20AntiBot,
    ERC20AntiWhale,
    ERC20Template,
    ERC20Template__factory,
} from "../../typechain-types";

describe("ERC20 Token", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let payments: Payments;
    let receiver: Signer;
    let receiver2: Signer;
    let tokenMultisender: Signer;
    let poolFactory: Signer;
    let nonfungiblePositionManager: Signer;
    let taxReceiver: Signer;
    let factory: ERC20TokenFactory;
    let indexer: Indexer;
    let tokenContract: ERC20Template;
    let antiBot: ERC20AntiBot;
    let antiWhale: ERC20AntiWhale;
    let ownerAddress: string;
    let antiBotAddress: string;
    let antiWhaleAddress: string;
    let tokenCreatorAddress: string;
    let taxReceiverAddress: string;
    let receiverAddress: string;
    let receiver2Address: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    let paymentsAdress: string;
    let tokenMultisenderAddress: string;
    let poolFactoryAddress: string;
    let nonfungiblePositionManagerAddress: string;
    const random = "MyToken"
    const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
    const tokenName = "MyToken";
    const tokenSymbol = "MTK";
    const initialSupply = 1000000; /// 1.000.000 tokens
    const tax = 10; /// 10% tax
    const serviceName = "ERC20CreationFee";
    const antibotServiceName = "ERC20AntiBot";
    const antiWhaleServiceName = "ERC20AntiWhale";
    let serviceNameId: string;

    beforeEach(async function () {
        [
            owner,
            tokenCreator,
            taxReceiver,
            receiver,
            receiver2,
            tokenMultisender,
            poolFactory,
            nonfungiblePositionManager
        ] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        tokenCreatorAddress = await tokenCreator.getAddress();
        taxReceiverAddress = await taxReceiver.getAddress();
        receiverAddress = await receiver.getAddress();
        receiver2Address = await receiver2.getAddress();
        tokenMultisenderAddress = await tokenMultisender.getAddress();
        poolFactoryAddress = await poolFactory.getAddress();
        nonfungiblePositionManagerAddress = await nonfungiblePositionManager.getAddress();

        const Indexer = await ethers.getContractFactory("Indexer");
        indexer = await Indexer.deploy();
        indexerAddress = await indexer.getAddress();
        const Factory = await ethers.getContractFactory("ERC20TokenFactory");
        const paymentsFactory = await ethers.getContractFactory("Payments");
        const antiBotFactory = await ethers.getContractFactory("ERC20AntiBot");
        const antiWhaleFactory = await ethers.getContractFactory("ERC20AntiWhale");
        payments = await paymentsFactory.deploy();
        paymentsAdress = await payments.getAddress();
        factory = await Factory.deploy(indexerAddress, paymentsAdress, serviceName);
        factoryAddress = await factory.getAddress();
        antiBot = await antiBotFactory.deploy(indexerAddress, paymentsAdress, antibotServiceName);
        antiBotAddress = await antiBot.getAddress();
        antiWhale = await antiWhaleFactory.deploy(indexerAddress, paymentsAdress, antiWhaleServiceName);
        antiWhaleAddress = await antiWhale.getAddress();
        await indexer.setAuthorizedOperator(factoryAddress, true);
        serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
        await payments.addService(serviceNameId, ethers.parseEther("0.1"));
        await payments.setService(serviceNameId, true);
        // Deploy ERC20 Template
        const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
        const ERC20Token = ERC20Template__factory.bytecode;
        
        const ERC20ByteCodeWithArgs = 
                ERC20Token + 
                abiCoder.encode([
                    "string", 
                    "string",
                    "address",
                    "address",
                    "address",
                    "address",
                    "uint256",
                    "uint256",
                    "bool",
                    "address[]",
                    "address[]"
                ], [
                    tokenName,
                    tokenSymbol, 
                    tokenCreatorAddress,
                    taxReceiverAddress,
                    antiBotAddress,
                    antiWhaleAddress,
                    initialSupply,
                    tax,
                    false,
                    [tokenMultisenderAddress, poolFactoryAddress, nonfungiblePositionManagerAddress],
                    [tokenMultisenderAddress]
                ]).slice(2);
        await factory.deployContract(salt, ERC20ByteCodeWithArgs, "ERC20", tokenName, tokenSymbol, {value: ethers.parseEther("0.1")});
        tokenAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20Template");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20Template;
    });
    it("should have the correct owner", async function () {
        const regiteredOwnerAddress = await tokenContract.owner();
        expect(regiteredOwnerAddress).to.be.equal(tokenCreatorAddress);
    });
    it("should have the correct balance", async function () {
        const balance = await tokenContract.balanceOf(tokenCreatorAddress);
        expect(balance).to.be.equal(ethers.parseEther("1000000"));
    });
    describe("Tax on Transfer", function () {
        it("Should charge the correct tax", async function () {
            const amount = 100 * 10 ** 18; /// 1000 tokens
            await tokenContract.connect(tokenCreator).transfer(receiverAddress, ethers.parseEther("1000"));
            const balance = await tokenContract.balanceOf(receiverAddress);
            expect(balance).to.be.equal(ethers.parseEther("1000"));
            await tokenContract.connect(tokenCreator).releaseAirdropMode();
            await tokenContract.connect(receiver).transfer(receiver2Address, ethers.parseEther("100"));
            const balance2 = await tokenContract.balanceOf(receiver2Address);
            const taxAmount = amount * tax / 100;
            const finalBalance = amount - taxAmount;
            expect(balance2).to.be.equal(finalBalance.toString());
        });
    });
});