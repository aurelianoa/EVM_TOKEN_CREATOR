import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    ERC20TokenMultiSender,
    Indexer,
    Payments,
    ERC20Mock,
    ERC20Mock__factory
} from "../../typechain-types";

describe("AirDrop", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let factory: ERC20TokenFactory;
    let tokenMultiSender: ERC20TokenMultiSender;
    let indexer: Indexer;
    let payments: Payments;
    let tokenContract: ERC20Mock;
    let ownerAddress: string;
    let tokenCreatorAddress: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    let paymentsAddress: string;
    let tokenMultiSenderAddress: string;
    /// 10 addresses
    let receivers: Signer[] = [];
    let receiversAddresses: string[] = [];
    const serviceName = "ERC20CreationFee";
    const aidropServiceName = "ERC20AirdropCreationFee";
    const projectName = "MyProject2024!";
    let serviceNameId: string;
    let airdropServiceNameId: string;
    let projectId:string;

    beforeEach(async function () {
        [
            owner,
            tokenCreator,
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
        projectId =  ethers.solidityPackedKeccak256(['string'], [projectName]);
        const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
        const ERC20ByteCodeWithArgs =
            ERC20Mock__factory.bytecode+
            abiCoder.encode(
                ["string", "string", "address"],
                ["MyToken", "MTK", tokenCreatorAddress]
            ).slice(2);
        await factory.connect(tokenCreator).deployContract(projectId, ERC20ByteCodeWithArgs, "ERC20", "My Token", "MTKN", {value: ethers.parseEther("0.1")});
        tokenAddress = ethers.getCreate2Address(factoryAddress, projectId, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        const tokenMultiSenderFactory = await ethers.getContractFactory("ERC20TokenMultiSender");
        tokenMultiSender = await tokenMultiSenderFactory.deploy(paymentsAddress, aidropServiceName);
        tokenMultiSenderAddress = await tokenMultiSender.getAddress();
        /// get the receivers addresses from the signers
        receiversAddresses = await Promise.all(receivers.map(async (receiver) => await receiver.getAddress()));
        airdropServiceNameId =  ethers.solidityPackedKeccak256(['string'], [aidropServiceName]);
        await payments.addService(airdropServiceNameId, ethers.parseEther("0.1"));
        await payments.setService(airdropServiceNameId, true);
        const tokenContractFactory = await ethers.getContractFactory("ERC20Mock");
        tokenContract = tokenContractFactory.attach(tokenAddress) as ERC20Mock;
        
    });
    
    it("Should send tokens to multiple addresses paying for the service", async function () {
        const amounts = [];
        for(let i = 0; i < receivers.length; i++) {
            amounts.push(ethers.parseEther("1"));
        }        
        const balance = await tokenContract.balanceOf(tokenCreatorAddress);
        /// aprove the tokenMultiSender to spend the tokens
        await tokenContract.connect(tokenCreator).approve(tokenMultiSenderAddress, ethers.parseEther("10"));
        
        await tokenMultiSender.connect(tokenCreator).airdropTokens(
            projectId,
            tokenAddress,
            receiversAddresses,
            amounts,
            ethers.parseEther("10"),
            {value: ethers.parseEther("1")} /// pay for the service of 10 addresses for 0.1 each
        );
        
        let totalAirdroped:bigint = 0n;
        for(let i = 0; i < receivers.length; i++) {
            const balance = await tokenContract.balanceOf(receiversAddresses[i]);
            totalAirdroped += balance;
            //console.log("Balance of:", receiversAddresses[i], balance);
        }
        expect(totalAirdroped).to.equal(ethers.parseEther("10"));
        
    });
    
});