import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    Indexer,
    Payments,
    ERC20Mock,
    ERC20Mock__factory,
    ERC20MockNoArgs__factory
} from "../../typechain-types";

describe("ERC20TokenCreationFactory", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let factory: ERC20TokenFactory;
    let indexer: Indexer;
    let payments: Payments;
    let tokenContract: ERC20Mock;
    let tokenCreator2: Signer;
    let ownerAddress: string;
    let tokenCreatorAddress: string;
    let tokenCreator2Address: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    let paymentsAddress: string;
    const serviceName = "ERC20CreationFee";
    let serviceNameId: string;
    
    beforeEach(async function () {
        [owner, tokenCreator, tokenCreator2] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        tokenCreatorAddress = await tokenCreator.getAddress();
        tokenCreator2Address = await tokenCreator2.getAddress();

        const Indexer = await ethers.getContractFactory("Indexer");
        indexer = await Indexer.deploy();
        indexerAddress = await indexer.getAddress();
        const paymentsFactory = await ethers.getContractFactory("Payments");
        payments = await paymentsFactory.deploy();
        paymentsAddress = await payments.getAddress();
        const Factory = await ethers.getContractFactory("ERC20TokenFactory");
        factory = await Factory.deploy(indexerAddress, paymentsAddress, serviceName);
        factoryAddress = await factory.getAddress();
        await indexer.setAuthorizedOperator(factoryAddress, true);
        serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
        await payments.addService(serviceNameId, ethers.parseEther("0.1"));
        await payments.setService(serviceNameId, true);
    });
    describe("Deploy ERC20", function () {
        it("Should deploy the same calculated address", async function () {
            const random = "MyProject2024!"
            const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
            const ERC20ByteCode = ERC20MockNoArgs__factory.bytecode;
            await factory.connect(tokenCreator).deployContract(salt, ERC20ByteCode, "ERC20", "My Token", "MTKN", {value: ethers.parseEther("0.1")});
            const calculatedAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCode]));
            const contractCreated = await indexer.getProjectInfoByIndex(salt);
            expect(contractCreated[1][0][0]).to.be.equal(calculatedAddress);
        });
        it("Should deploy the same calculated address with args", async function () {
            const random = "MyAnotherProject2024!"
            const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
            const tokenName = "MyToken";
            const tokenSymbol = "MTK";
            const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
            const ERC20ByteCode = ERC20Mock__factory.bytecode;
            const ERC20ByteCodeWithArgs = 
                ERC20ByteCode + 
                abiCoder.encode(["string", "string", "address"], [tokenName, tokenSymbol, tokenCreatorAddress]).slice(2);

    
            await factory.connect(tokenCreator).deployContract(salt, ERC20ByteCodeWithArgs, "ERC20", "My Token", "MTKN", {value: ethers.parseEther("0.1")});
            const calculatedAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
            const contractCreated = await indexer.getProjectInfoByIndex(salt);
            expect(contractCreated[1][0][0]).to.be.equal(calculatedAddress);
        });
    });
    describe("ERC20 Ownership and Balance", function () {
        beforeEach(async function () {
            const random = "MyAnotherProject2024!"
            const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
            const tokenName = "MyToken";
            const tokenSymbol = "MTK";
            const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
            const ERC20ByteCode = ERC20Mock__factory.bytecode;
            const ERC20ByteCodeWithArgs = 
                ERC20ByteCode + 
                abiCoder.encode(["string", "string", "address"], [tokenName, tokenSymbol, tokenCreatorAddress]).slice(2);

    
            await factory.connect(tokenCreator).deployContract(salt, ERC20ByteCodeWithArgs, "ERC20", "My Token", "MTKN", {value: ethers.parseEther("0.1")});
            tokenAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        });
        it("should have the correct owner", async function () {
            const ERC20Mock = await ethers.getContractFactory("ERC20Mock");
            tokenContract = ERC20Mock.attach(tokenAddress) as ERC20Mock;
            const regiteredOwnerAddress = await tokenContract.owner();
            expect(regiteredOwnerAddress).to.be.equal(tokenCreatorAddress);
        });
        it("should have the correct balance", async function () {
            const ERC20Mock = await ethers.getContractFactory("ERC20Mock");
            tokenContract = ERC20Mock.attach(tokenAddress) as ERC20Mock;
            const balance = await tokenContract.balanceOf(tokenCreatorAddress);
            expect(balance).to.be.equal(ethers.parseEther("1000000"));
        });
    });
    describe("Edge Cases", function () {
        it("Should fail if the contract is already deployed whith the same index but from another owner", async function () {
            const random = "MyAnotherProject2024!"
            const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
            const tokenName = "MyToken";
            const tokenSymbol = "MTK";
            const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
            const ERC20ByteCode = ERC20Mock__factory.bytecode;
            const ERC20ByteCodeWithArgs = 
                ERC20ByteCode + 
                abiCoder.encode(["string", "string", "address"], [tokenName, tokenSymbol, tokenCreatorAddress]).slice(2);
            await factory.connect(tokenCreator).deployContract(salt, ERC20ByteCodeWithArgs, "ERC20", "My Token", "MTKN", {value: ethers.parseEther("0.1")});
            const ERC20ByteCodeWithArgs2 = 
                ERC20ByteCode + 
                abiCoder.encode(["string", "string", "address"], ["AnotherToken", "ATK", tokenCreator2Address]).slice(2);
            await expect(factory.connect(tokenCreator2).deployContract(salt, ERC20ByteCodeWithArgs2, "My Token", "MTKN", "ERC20")).to.be.revertedWithCustomError(indexer, "ProjectIndexAlreadyRegistered");
            
        });
        it("Should fail if the contract is already deployed", async function () {
            /// The Owner registers the contract
            const random = "MyAnotherProject2024!"
            const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
            const tokenName = "MyToken";
            const tokenSymbol = "MTK";
            const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
            const ERC20ByteCode = ERC20Mock__factory.bytecode;
            const ERC20ByteCodeWithArgs = 
                ERC20ByteCode + 
                abiCoder.encode(["string", "string", "address"], [tokenName, tokenSymbol, tokenCreatorAddress]).slice(2);
            await factory.connect(tokenCreator).deployContract(salt, ERC20ByteCodeWithArgs, "ERC20", "My Token", "MTKN", {value: ethers.parseEther("0.1")});
            /// get the address
            const contractAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
            /// try to register the same contract directly with a different index
            const random2 = "AdminProject2024!"
            const salt2 =  ethers.solidityPackedKeccak256(['string'], [random2]);
            await expect(indexer.registerProject(salt2, tokenCreatorAddress, contractAddress, "ERC20", "My Token", "MTKN")).to.be.revertedWithCustomError(indexer, "ProjectContractAlreadyRegistered");
        });
    });
});