
import { expect } from "chai";
import { ethers, network } from "hardhat";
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

describe("Use AntiBot and AntiWhale and Pay", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let payments: Payments;
    let receiver: Signer;
    let receiver2: Signer;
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
    const random = "MyToken"
    const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
    const tokenName = "MyToken";
    const tokenSymbol = "MTK";
    const initialSupply = 1000000; /// 1.000.000 tokens
    const tax = 0; /// 0% tax
    const serviceName = "ERC20CreationFee";
    const antibotServiceName = "ERC20AntiBot";
    const antiWhaleServiceName = "ERC20AntiWhale";
    let serviceNameId: string;
    let antibotServiceNameId: string;
    let antiWhaleServiceNameId: string;
    interface Options {
        maxAmountPerTrade: bigint;
        maxAmountTotal: bigint; /// require to get the traders balance
        timeLimitPerTrade: bigint;
        activePeriod: bigint;
        activePeriodStarted: bigint;
        active: boolean;
    }

    beforeEach(async function () {
        [owner, tokenCreator, taxReceiver, receiver, receiver2] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        tokenCreatorAddress = await tokenCreator.getAddress();
        taxReceiverAddress = await taxReceiver.getAddress();
        receiverAddress = await receiver.getAddress();
        receiver2Address = await receiver2.getAddress();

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
                    [],
                    []
                ]).slice(2);
        await factory.connect(tokenCreator).deployContract(salt, ERC20ByteCodeWithArgs, "ERC20", tokenName, tokenSymbol, {value: ethers.parseEther("0.1")});
        tokenAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20Template");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20Template;
        antibotServiceNameId = ethers.solidityPackedKeccak256(['string'], [antibotServiceName]);
        await payments.addService(antibotServiceNameId, ethers.parseEther("0.1"));
        await payments.setService(antibotServiceNameId, true);

        antiWhaleServiceNameId =  ethers.solidityPackedKeccak256(['string'], [antiWhaleServiceName]);
        await payments.addService(antiWhaleServiceNameId, ethers.parseEther("0.1"));
        await payments.setService(antiWhaleServiceNameId, true);
        
    });
    it("Should be able to register and pay for the AntiBot", async function () {
        await antiBot.connect(tokenCreator).setCanUseAntiBot(
            salt,
            tokenAddress,
            {value: ethers.parseEther("0.1")}
        );
        expect(await antiBot.isActive(tokenAddress)).to.be.true;
    });
    it("Should be able to register and pay for the AntiWhale", async function () {
        const options:Options = {
            maxAmountPerTrade: 100n,
            maxAmountTotal: 1000n,
            timeLimitPerTrade: 10n,
            activePeriod: 100n,
            activePeriodStarted: 0n,
            active: true
        };
        await antiWhale.connect(tokenCreator).setCanUseAntiWhale(
            salt,
            tokenAddress,
            options,
            {value: ethers.parseEther("0.1")}
        );
        expect(await antiWhale.isActive(tokenAddress)).to.be.true;
    });
    
    describe("AntiBot and AntiWhale", function () {
        beforeEach(async function () {
            await tokenContract.connect(tokenCreator).transfer(receiverAddress, ethers.parseEther("1000"));
            await tokenContract.connect(tokenCreator).releaseAirdropMode();
        });
        
        it("Should not let a bot to trade", async function () {
            await antiBot.connect(tokenCreator).setCanUseAntiBot(
                salt,
                tokenAddress,
                {value: ethers.parseEther("0.1")}
            );

            await tokenContract.connect(tokenCreator).transfer(receiverAddress, ethers.parseEther("1000"));
            await ethers.provider.send("evm_mine", []);
            // send 2 transacions inside the same block
            await ethers.provider.send("evm_setAutomine", [false]);
            await ethers.provider.send("evm_setIntervalMining", [0]);
            
            await tokenContract.connect(receiver).transfer(receiver2Address, ethers.parseEther("20"));
            await expect(tokenContract.connect(receiver2).transfer(receiverAddress, ethers.parseEther("20"))).to.be.revertedWithCustomError(tokenContract, "BotDetected()");
            await ethers.provider.send("evm_setAutomine", [true]);
            await ethers.provider.send("evm_mine", []);
        });
        
        it("Should not let a whale to trade", async function () {
            const options:Options = {
                maxAmountPerTrade: 100n,
                maxAmountTotal: 1000n,
                timeLimitPerTrade: 10n,
                activePeriod: 100n,
                activePeriodStarted: 0n,
                active: true
            };
            await antiWhale.connect(tokenCreator).setCanUseAntiWhale(
                salt,
                tokenAddress,
                options,
                {value: ethers.parseEther("0.1")}
            );
       
            await expect(tokenContract.connect(receiver).transfer(receiver2Address, ethers.parseEther("200"))).to.be.revertedWithCustomError(tokenContract, "WhaleDetected()");
            
        });
        it("It should let a trade if the wallet is exempt", async function () {
            const options:Options = {
                maxAmountPerTrade: 100n,
                maxAmountTotal: 1000n,
                timeLimitPerTrade: 10n,
                activePeriod: 100n,
                activePeriodStarted: 0n,
                active: true
            };
            await antiWhale.connect(tokenCreator).setCanUseAntiWhale(
                salt,
                tokenAddress,
                options,
                {value: ethers.parseEther("0.1")}
            );
            await antiWhale.connect(tokenCreator).setExempt(tokenAddress, receiver2Address, true);
            await tokenContract.connect(receiver).transfer(receiver2Address, ethers.parseEther("200"));
            const balance = await tokenContract.balanceOf(receiver2Address);
            expect(balance).to.be.equal(ethers.parseEther("200"));
        });
    
    });
});