import { expect } from "chai";
import { ethers, network } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    ERC20TokenFactoryDistributor,
    Indexer,
    Payments,
    ERC20AntiBot,
    ERC20AntiWhale,
    ERC20Template,
    ERC20Template__factory,
    ERC20TemplateDistributor,
    ERC20TemplateDistributor__factory,
    Router,
} from "../../typechain-types";
import exp from "constants";

describe.only("Use The Router with AntiBot and AntiWhale and Pay", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let payments: Payments;
    let receiver: Signer;
    let receiver2: Signer;
    let taxReceiver: Signer;
    let factory: ERC20TokenFactory;
    let factoryDist: ERC20TokenFactoryDistributor;
    let indexer: Indexer;
    let tokenContract: ERC20Template;
    let tokenContractDist: ERC20TemplateDistributor;
    let antiBot: ERC20AntiBot;
    let antiWhale: ERC20AntiWhale;
    let router: Router;
    let ownerAddress: string;
    let antiBotAddress: string;
    let antiWhaleAddress: string;
    let tokenCreatorAddress: string;
    let taxReceiverAddress: string;
    let receiverAddress: string;
    let receiver2Address: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let tokenAddressDist: string;
    let factoryAddress: string;
    let factoryAddressDist: string;
    let paymentsAdress: string;
    let routerAddress: string;
    const random = "MyToken"
    const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
    const tokenName = "MyToken";
    const tokenSymbol = "MTK";
    const initialSupply = 1000000; /// 1.000.000 tokens
    const tax = 0; /// 0% tax
    const serviceName = "ERC20CreationFee";
    const serviceNameDist = "ERC20CreationDistributionFee";
    const antibotServiceName = "ERC20AntiBot";
    const antiWhaleServiceName = "ERC20AntiWhale";
    let serviceNameId: string;
    let serviceNameDistId: string;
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

    interface TokenOptions {
      _projectId: string;
      _byteCode: string;
      _type: string;
      _name: string;
      _symbol: string;
      _accounts: string[];
      _amounts: number[];
    }


    let ERC20ByteCodeWithArgs:string;
    let ERC20ByteCodeWithArgsDist:string;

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
      const FactoryDist = await ethers.getContractFactory("ERC20TokenFactoryDistributor");
      const paymentsFactory = await ethers.getContractFactory("Payments");
      const antiBotFactory = await ethers.getContractFactory("ERC20AntiBot");
      const antiWhaleFactory = await ethers.getContractFactory("ERC20AntiWhale");
      payments = await paymentsFactory.deploy();
      paymentsAdress = await payments.getAddress();
      factory = await Factory.deploy(indexerAddress, paymentsAdress, serviceName);
      factoryAddress = await factory.getAddress();
      factoryDist = await FactoryDist.deploy(indexerAddress, paymentsAdress, serviceNameDist);
      factoryAddressDist = await factoryDist.getAddress();
      antiBot = await antiBotFactory.deploy(indexerAddress, paymentsAdress, antibotServiceName);
      antiBotAddress = await antiBot.getAddress();
      antiWhale = await antiWhaleFactory.deploy(indexerAddress, paymentsAdress, antiWhaleServiceName);
      antiWhaleAddress = await antiWhale.getAddress();
      
      await indexer.setAuthorizedOperator(factoryAddress, true);
      await indexer.setAuthorizedOperator(factoryAddressDist, true);
  
      serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
      await payments.addService(serviceNameId, ethers.parseEther("0.1"));
      await payments.setService(serviceNameId, true);

      serviceNameDistId =  ethers.solidityPackedKeccak256(['string'], [serviceNameDist]);
      await payments.addService(serviceNameDistId, ethers.parseEther("0.2"));
      await payments.setService(serviceNameDistId, true);

      /// Router setup
      
      antibotServiceNameId = ethers.solidityPackedKeccak256(['string'], [antibotServiceName]);
      antiWhaleServiceNameId =  ethers.solidityPackedKeccak256(['string'], [antiWhaleServiceName]);
      const services = [
        serviceNameId,
        serviceNameDistId,
        antibotServiceNameId,
        antiWhaleServiceNameId
      ];
      const contracts = [
        factoryAddress,
        factoryAddressDist,
        antiBotAddress,
        antiWhaleAddress
      ]
      const RouterFactory = await ethers.getContractFactory("Router");
      
      router = await RouterFactory.deploy(
          indexerAddress,
          paymentsAdress,
          contracts,
          services
      );
      
      routerAddress = await router.getAddress();
      await indexer.setAuthorizedOperator(routerAddress, true);
      
      await payments.addService(antibotServiceNameId, ethers.parseEther("0.1"));
      await payments.setService(antibotServiceNameId, true);

      await payments.addService(antiWhaleServiceNameId, ethers.parseEther("0.1"));
      await payments.setService(antiWhaleServiceNameId, true);
      
    });
    describe("Deploy with router full settings", function () {
      beforeEach(async function () {
        
        const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
        const ERC20Token = ERC20Template__factory.bytecode;
        
        ERC20ByteCodeWithArgs = 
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
              tokenCreatorAddress, // partial owner
              taxReceiverAddress,
              antiBotAddress,
              antiWhaleAddress,
              initialSupply,
              tax,
              false,
              [],
              []
          ]).slice(2);
        

          const ERC20TokenDist = ERC20TemplateDistributor__factory.bytecode;
          ERC20ByteCodeWithArgsDist = 
            ERC20TokenDist + 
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
      });
      it("Should deploy the contract", async function () {
        const options:Options = {
          maxAmountPerTrade: 100n,
          maxAmountTotal: 1000n,
          timeLimitPerTrade: 10n,
          activePeriod: 100n,
          activePeriodStarted: 0n,
          active: false
        };
        const tokenOptions:TokenOptions = {
          _projectId: salt,
          _byteCode: ERC20ByteCodeWithArgsDist,
          _type: "ERC20",
          _name: tokenName,
          _symbol: tokenSymbol,
          _accounts: [],
          _amounts: []
        }
        tokenAddress = ethers.getCreate2Address(routerAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgsDist]));
        await router.connect(tokenCreator).createTokenBundle(
          salt,
          false,
          initialSupply,
          tokenCreatorAddress,
          serviceNameDist,
          antibotServiceName,
          antiWhaleServiceName,
          tokenOptions,
          false,
          options,
        {value: ethers.parseEther("0.4")}); /// tokenFactory + antiBot + antiWhale fees
        
        
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20TemplateDistributor");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20TemplateDistributor;
        const regiteredOwnerAddress = await tokenContract.owner();
        expect(regiteredOwnerAddress).to.be.equal(tokenCreatorAddress);
        const balance = await tokenContract.balanceOf(tokenCreatorAddress);
        expect(balance).to.be.equal(ethers.parseEther("1000000"));
        
      });
      
      it("Should deploy the contract and distribute", async function () {
        const options:Options = {
          maxAmountPerTrade: 100n,
          maxAmountTotal: 1000n,
          timeLimitPerTrade: 10n,
          activePeriod: 100n,
          activePeriodStarted: 0n,
          active: false
        };
        const tokenOptions:TokenOptions = {
          _projectId: salt,
          _byteCode: ERC20ByteCodeWithArgsDist,
          _type: "ERC20",
          _name: tokenName,
          _symbol: tokenSymbol,
          _accounts: [receiverAddress, receiver2Address],
          _amounts: [50,50]
        }        
        tokenAddress = ethers.getCreate2Address(routerAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgsDist]));
        await router.connect(tokenCreator).createTokenBundle(
          salt,
          true,
          initialSupply,
          tokenCreatorAddress,
          serviceNameDist,
          antibotServiceName,
          antiWhaleServiceName,
          tokenOptions,
          false,
          options,
        {value: ethers.parseEther("0.4")}); /// tokenFactory+distribute + antiBot + antiWhale fees
        
        
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20TemplateDistributor");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20TemplateDistributor;
        const regiteredOwnerAddress = await tokenContract.owner();
        expect(regiteredOwnerAddress).to.be.equal(tokenCreatorAddress);
        const balance = await tokenContract.balanceOf(receiverAddress);
        const balance2 = await tokenContract.balanceOf(receiver2Address);
        const _initialSupply = await tokenContract.totalSupply();

        expect(balance).to.be.equal(_initialSupply * 50n / 100n);
        expect(balance2).to.be.equal(_initialSupply * 50n / 100n);
    
        
      });
      it.only("Should deploy the contract with Antibot", async function () {
        const options:Options = {
          maxAmountPerTrade: 100n,
          maxAmountTotal: 1000n,
          timeLimitPerTrade: 10n,
          activePeriod: 100n,
          activePeriodStarted: 0n,
          active: false
        };
        const tokenOptions:TokenOptions = {
          _projectId: salt,
          _byteCode: ERC20ByteCodeWithArgsDist,
          _type: "ERC20",
          _name: tokenName,
          _symbol: tokenSymbol,
          _accounts: [],
          _amounts: []
        }
        tokenAddress = ethers.getCreate2Address(routerAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgsDist]));
        await router.connect(tokenCreator).createTokenBundle(
          salt,
          false,
          initialSupply,
          tokenCreatorAddress,
          serviceNameDist,
          antibotServiceName,
          antiWhaleServiceName,
          tokenOptions,
          true,
          options,
        {value: ethers.parseEther("0.4")}); /// tokenFactory + antiBot + antiWhale fees
        
        
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20TemplateDistributor");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20TemplateDistributor;
        const regiteredOwnerAddress = await tokenContract.owner();
        expect(regiteredOwnerAddress).to.be.equal(tokenCreatorAddress);
        const balance = await tokenContract.balanceOf(tokenCreatorAddress);
        expect(balance).to.be.equal(ethers.parseEther("1000000"));

        const tokenInfo = await router.getTokenInfo(
          tokenAddress,
          salt,
          antibotServiceName,
          antiWhaleServiceName
        );
        //console.log('TokenInfo', tokenInfo);
        expect(tokenInfo[0]).to.be.equal('ERC20');
        expect(tokenInfo[1]).to.be.equal(tokenName);
        expect(tokenInfo[2]).to.be.equal(tokenSymbol);
        expect(tokenInfo[3]).to.be.equal(tokenCreatorAddress);
        expect(tokenInfo[4]).to.be.equal(salt);
        expect(tokenInfo[5]).to.be.equal(true);

        expect(await antiBot.isActive(tokenAddress)).to.be.true;

        await antiBot.connect(tokenCreator).setActive(
          tokenAddress,
          false
        );
        expect(await antiBot.isActive(tokenAddress)).to.be.false;
        
      });
      /*
      it("Should get the token info", async function () {
        const options:Options = {
          maxAmountPerTrade: 100n,
          maxAmountTotal: 1000n,
          timeLimitPerTrade: 10n,
          activePeriod: 100n,
          activePeriodStarted: 0n,
          active: true
        };
        const tokenOptions:TokenOptions = {
          _projectId: salt,
          _byteCode: ERC20ByteCodeWithArgs,
          _type: "ERC20",
          _name: tokenName,
          _symbol: tokenSymbol,
          _accounts: [],
          _amounts: []
        }
        tokenAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        await router.connect(tokenCreator).createToken(
          salt,
          tokenAddress,
          false,
          serviceName,
          antibotServiceName,
          antiWhaleServiceName,
          tokenOptions,
          true,
          options,
        {value: ethers.parseEther("0.3")}); /// tokenFactory + antiBot + antiWhale fees
        
        
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20Template");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20Template;
        const tokenInfo = await router.getTokenInfo(
          tokenAddress,
          salt,
          antibotServiceName,
          antiWhaleServiceName
        );
        //console.log('TokenInfo', tokenInfo);
        expect(tokenInfo[0]).to.be.equal('ERC20');
        expect(tokenInfo[1]).to.be.equal(tokenName);
        expect(tokenInfo[2]).to.be.equal(tokenSymbol);
        expect(tokenInfo[3]).to.be.equal(tokenCreatorAddress);
        expect(tokenInfo[4]).to.be.equal(salt);
        expect(tokenInfo[5]).to.be.equal(true);
      });
      it("Should update the token on Antibot and get the token info", async function () {
        const options:Options = {
          maxAmountPerTrade: 100n,
          maxAmountTotal: 1000n,
          timeLimitPerTrade: 10n,
          activePeriod: 100n,
          activePeriodStarted: 0n,
          active: true
        };
        const tokenOptions:TokenOptions = {
          _projectId: salt,
          _byteCode: ERC20ByteCodeWithArgs,
          _type: "ERC20",
          _name: tokenName,
          _symbol: tokenSymbol,
          _accounts: [],
          _amounts: []
        }
        tokenAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        await router.connect(tokenCreator).createToken(
          salt,
          tokenAddress,
          false,
          serviceName,
          antibotServiceName,
          antiWhaleServiceName,
          tokenOptions,
          true,
          options,
        {value: ethers.parseEther("0.3")}); /// tokenFactory + antiBot + antiWhale fees
        
        
        const ERC20TemplateFactory = await ethers.getContractFactory("ERC20Template");
        tokenContract = ERC20TemplateFactory.attach(tokenAddress) as ERC20Template;
        const tokenInfo = await router.getTokenInfo(
          tokenAddress,
          salt,
          antibotServiceName,
          antiWhaleServiceName
        );
        //console.log('TokenInfo', tokenInfo);
        expect(tokenInfo[0]).to.be.equal('ERC20');
        expect(tokenInfo[1]).to.be.equal(tokenName);
        expect(tokenInfo[2]).to.be.equal(tokenSymbol);
        expect(tokenInfo[3]).to.be.equal(tokenCreatorAddress);
        expect(tokenInfo[4]).to.be.equal(salt);
        expect(tokenInfo[5]).to.be.equal(true);

        expect(await antiBot.isActive(tokenAddress)).to.be.true;

        /// deactivate the antibot
        const AntiBotOptions = {
          _antiBotServiceName: antibotServiceName,
          _antiBotServiceId: antibotServiceNameId,
          _projectId: salt,
          _tokenAddress: tokenAddress,
          _setAntiBot: false,
          _action: 'setActive'
        }
        await router.connect(tokenCreator).AntiBot(
          AntiBotOptions,
          {value: ethers.parseEther("0")}
        );
        expect(await antiBot.isActive(tokenAddress)).to.be.false;
      });
      */
    });
});