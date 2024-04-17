// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
/// @dev WIP
contract ERC20MockNoArgs is ERC20, Ownable {
    constructor() ERC20("My Token", "MTKN") Ownable(msg.sender) {
        _mint(msg.sender, 1000000 * 10 ** 18);
    }
}