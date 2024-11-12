import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactoryDistributor,
    Indexer,
    Payments,
    ERC20AntiBot,
    ERC20AntiWhale,
    ERC20TemplateDistributor,
    ERC20TemplateDistributor__factory,
} from "../../typechain-types";

describe.only("ERC20 Token deploy and pay", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let payments: Payments;
    let receiver: Signer;
    let receiver2: Signer;
    let receiver3: Signer;
    let receiver4: Signer;
    let receiver5: Signer;
    let tokenMultisender: Signer;
    let poolFactory: Signer;
    let nonfungiblePositionManager: Signer;
    let taxReceiver: Signer;
    let factory: ERC20TokenFactoryDistributor;
    let indexer: Indexer;
    let tokenContract: ERC20TemplateDistributor;
    let antiBot: ERC20AntiBot;
    let antiWhale: ERC20AntiWhale;
    let ownerAddress: string;
    let antiBotAddress: string;
    let antiWhaleAddress: string;
    let tokenCreatorAddress: string;
    let taxReceiverAddress: string;
    let receiverAddress: string;
    let receiver2Address: string;
    let receiver3Address: string;
    let receiver4Address: string;
    let receiver5Address: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    let paymentsAdress: string;
    let tokenMultisenderAddress: string;
    let poolFactoryAddress: string;
    let nonfungiblePositionManagerAddress: string;
    const random = "MyProject2024!"
    const projectId =  ethers.solidityPackedKeccak256(['string'], [random]);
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
            receiver3,
            receiver4,
            receiver5,
            tokenMultisender,
            poolFactory,
            nonfungiblePositionManager
        ] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        tokenCreatorAddress = await tokenCreator.getAddress();
        taxReceiverAddress = await taxReceiver.getAddress();
        receiverAddress = await receiver.getAddress();
        receiver2Address = await receiver2.getAddress();
        receiver3Address = await receiver3.getAddress();
        receiver4Address = await receiver4.getAddress();
        receiver5Address = await receiver5.getAddress();
        tokenMultisenderAddress = await tokenMultisender.getAddress();
        poolFactoryAddress = await poolFactory.getAddress();
        nonfungiblePositionManagerAddress = await nonfungiblePositionManager.getAddress();

        const Indexer = await ethers.getContractFactory("Indexer");
        indexer = await Indexer.deploy();
        indexerAddress = await indexer.getAddress();
        const Factory = await ethers.getContractFactory("ERC20TokenFactoryDistributor");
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

    });
    it("should deploy and pay for the service", async function () {
        // Deploy ERC20 Template
        const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
        const ERC20Token = ERC20TemplateDistributor__factory.bytecode;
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
        await factory.connect(tokenCreator).deployContract(
            projectId,
            ERC20ByteCodeWithArgs,
            "ERC20",
            tokenName,
            tokenSymbol,
            [receiver3Address, receiver4Address, receiver5Address],
            [40, 30, 30],
            {value: ethers.parseEther("0.1")}
        );
        tokenAddress = ethers.getCreate2Address(factoryAddress, projectId, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20TemplateDistributor");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20TemplateDistributor;
        const contractCreated = await indexer.getProjectInfoByIndex(projectId);
        expect(contractCreated[1][0][0]).to.be.equal(tokenAddress);
    });
    it("should have the correct balance", async function () {
        const balance = await tokenContract.balanceOf(receiver3Address);
        const balance2 = await tokenContract.balanceOf(receiver4Address);
        const balance3 = await tokenContract.balanceOf(receiver5Address);
        const initialSupply = await tokenContract.totalSupply();

        expect(balance).to.be.equal(initialSupply * 40n / 100n);
        expect(balance2).to.be.equal(initialSupply * 30n / 100n);
        expect(balance3).to.be.equal(initialSupply * 30n / 100n);
    });
});