// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import { IERC20 }  from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract ERC20transferMock {

    event Received(address token, address to, uint256 amount);
    
    function sendToken(address _token, uint256 _amount) external {
        IERC20(_token).transferFrom(msg.sender, address(this), _amount);
        emit Received(_token, msg.sender, _amount);
    }

    function getTokenBalance(address _token) external view returns (uint256) {
        return IERC20(_token).balanceOf(address(this));
    }

}