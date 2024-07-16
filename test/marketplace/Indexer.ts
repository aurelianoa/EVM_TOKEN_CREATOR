import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";

import {
    Indexer,
    ERC20MockNoArgs,
} from "../../typechain-types";
/*
describe("Marketplace Indexer", function () {
    let owner: Signer;
    let erc20: ERC20MockNoArgs;
    let indexer: Indexer;
    let erc20Address: string;
    let ownerAddress: string;
    const random = "MyProject2024!"
    const projectId =  ethers.solidityPackedKeccak256(['string'], [random]);

    beforeEach(async function () {
        [owner] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        const IndexerFactory = await ethers.getContractFactory("Indexer");
        indexer = await IndexerFactory.deploy();
        const ERC20MockFactory = await ethers.getContractFactory("ERC20MockNoArgs");
        erc20 = await ERC20MockFactory.deploy();
        erc20Address = await erc20.getAddress();
    });
    it("Should add a project", async function () {
        await indexer.registerProject(projectId, ownerAddress, erc20Address, "ERC20");
        const project = await indexer.getProjectInfoByIndex(projectId);
        expect(project[1][0][0]).to.be.equal(erc20Address);
    });
    it("should revert for new projects if id 0 is assgined to an owner", async function () {
        const registeredProject = await indexer.projectIndex(erc20Address); ///0x0000000000000000000000000000000000000000000000000000000000000000
        console.log("index", registeredProject);
        

        await indexer.registerProject(registeredProject, ownerAddress, erc20Address, "ERC20");
        const projectOwner = await indexer.getProjectOwner(registeredProject);
        console.log("owner", projectOwner);
        const ERC20MockFactory = await ethers.getContractFactory("ERC20MockNoArgs");
        const erc202 = await ERC20MockFactory.deploy();
        const erc202Address = await erc202.getAddress();
        const tx = indexer.registerProject(registeredProject, ownerAddress, erc202Address, "ERC20");
        await expect(tx).to.be.revertedWithCustomError(indexer, 'ProjectIndexAlreadyRegistered');

        const tx2 = indexer.registerProject(projectId, ownerAddress, erc202Address, "ERC20");
        await expect(tx2).to.be.revertedWithCustomError(indexer, 'ProjectContractAlreadyRegistered'); 
    });
    it("Should not met add another contract if a project is already registered", async function () {
        await indexer.registerProject(projectId, ownerAddress, erc20Address, "ERC20");
        const ERC20MockFactory = await ethers.getContractFactory("ERC20MockNoArgs");
        const erc202 = await ERC20MockFactory.deploy();
        const erc202Address = await erc202.getAddress();
        const tx = indexer.registerProject(projectId, ownerAddress, erc202Address, "ERC20");
        await expect(tx).to.be.revertedWithCustomError(indexer, 'ProjectIndexAlreadyRegistered');
    });
});
*/
