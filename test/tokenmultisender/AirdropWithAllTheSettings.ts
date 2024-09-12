import { expect } from "chai";
import { ethers, network } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    ERC20TokenMultiSender,
    Indexer,
    Payments,
    ERC20AntiBot,
    ERC20AntiWhale,
    ERC20Template,
    ERC20Template__factory,
} from "../../typechain-types";

describe("Airdrop: Use AntiBot and AntiWhale and Pay", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let payments: Payments;
    let receiver: Signer;
    let receiver2: Signer;
    let taxReceiver: Signer;
    let factory: ERC20TokenFactory;
    let tokenMultiSender: ERC20TokenMultiSender;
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
    let tokenMultiSenderAddress: string;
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

    let receivers: Signer[] = [];
    let receiversAddresses: string[] = [];
    const aidropServiceName = "ERC20AirdropCreationFee";
    let airdropServiceNameId: string;

    beforeEach(async function () {
        [
            owner,
            tokenCreator, 
            taxReceiver,
            receiver,
            receiver2,
            receivers[0], 
            receivers[1], 
            receivers[2],
            receivers[3],
            receivers[4], 
            receivers[5],
            receivers[6],
            receivers[7],
            receivers[8],
            receivers[9]
        ] = await ethers.getSigners();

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
        
        antibotServiceNameId = ethers.solidityPackedKeccak256(['string'], [antibotServiceName]);
        await payments.addService(antibotServiceNameId, ethers.parseEther("0.1"));
        await payments.setService(antibotServiceNameId, true);

        antiWhaleServiceNameId =  ethers.solidityPackedKeccak256(['string'], [antiWhaleServiceName]);
        await payments.addService(antiWhaleServiceNameId, ethers.parseEther("0.1"));
        await payments.setService(antiWhaleServiceNameId, true);

        const tokenMultiSenderFactory = await ethers.getContractFactory("ERC20TokenMultiSender");
        tokenMultiSender = await tokenMultiSenderFactory.deploy(paymentsAdress, aidropServiceName);
        tokenMultiSenderAddress = await tokenMultiSender.getAddress();
        receiversAddresses = await Promise.all(receivers.map(async (receiver) => await receiver.getAddress()));
        airdropServiceNameId =  ethers.solidityPackedKeccak256(['string'], [aidropServiceName]);
        await payments.addService(airdropServiceNameId, ethers.parseEther("0.1"));
        await payments.setService(airdropServiceNameId, true);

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
                    true,
                    [tokenMultiSenderAddress],
                    [tokenMultiSenderAddress]
                ]).slice(2);
        await factory.connect(tokenCreator).deployContract(salt, ERC20ByteCodeWithArgs, "ERC20", tokenName, tokenSymbol, {value: ethers.parseEther("0.1")});
        tokenAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));

        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20Template");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20Template;
        
        /// register Anitbot
        await antiBot.connect(tokenCreator).setCanUseAntiBot(
            salt,
            tokenAddress,
            {value: ethers.parseEther("0.1")}
        );
        /// register AntiWhale
        
        const options:Options = {
            maxAmountPerTrade: ethers.parseEther("100"),
            maxAmountTotal: ethers.parseEther("100000"),
            timeLimitPerTrade: 7200n, /// 2 hours
            activePeriod: 172800n, // 2 days
            activePeriodStarted: 0n,
            active: true
        };
        await antiWhale.connect(tokenCreator).setCanUseAntiWhale(
            salt,
            tokenAddress,
            options,
            {value: ethers.parseEther("0.1")}
        );
    });
    it("Should send tokens to multiple addresses paying for the service", async function () {
        const amounts = [];
        
        for(let i = 0; i < receivers.length; i++) {
            amounts.push(ethers.parseEther("100"));
        }  
        
        
        /// aprove the tokenMultiSender to spend the tokens
        await tokenContract.connect(tokenCreator).approve(tokenMultiSenderAddress, ethers.parseEther("1000"));
        /// @note the tokenMultiSender should are registered as exemptions on the deployment of the contract

        //await antiWhale.connect(tokenCreator).setExempt(tokenAddress, tokenMultiSenderAddress, true);
        //await antiBot.connect(tokenCreator).setExempt(tokenAddress, tokenMultiSenderAddress, true);
        //await tokenContract.connect(tokenCreator).setNotTaxable(tokenMultiSenderAddress, true);
        
        await tokenMultiSender.connect(tokenCreator).airdropTokens(
            salt,
            tokenAddress,
            receiversAddresses,
            amounts,
            ethers.parseEther("1000"),
            {value: ethers.parseEther("1")} /// pay for the service of 10 addresses for 0.1 each
        );
        
        let totalAirdroped:bigint = 0n;
        for(let i = 0; i < receivers.length; i++) {
            const balance = await tokenContract.balanceOf(receiversAddresses[i]);
            totalAirdroped += balance;
        }
        expect(totalAirdroped).to.equal(ethers.parseEther("1000"));
    });
    
});