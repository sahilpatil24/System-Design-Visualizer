package com.sdv.api.user;

import com.sdv.api.user.dto.UpdateUsernameRequest;
import com.sdv.api.user.dto.UserProfileResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserProfileResponse me(Authentication authentication) {
        return userService.getProfile(authentication.getName());
    }

    @PatchMapping("/me/username")
    public UserProfileResponse updateUsername(@Valid @RequestBody UpdateUsernameRequest request, Authentication authentication) {
        return userService.updateUsername(authentication.getName(), request.getUsername());
    }
}