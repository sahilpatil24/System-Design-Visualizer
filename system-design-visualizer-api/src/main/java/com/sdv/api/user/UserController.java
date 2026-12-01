package com.sdv.api.user;

import com.sdv.api.user.dto.UpdateUsernameRequest;
import com.sdv.api.user.dto.UserProfileResponse;
import com.sdv.api.user.dto.UserSearchResult;
import com.sdv.api.user.dto.PublicUserProfileResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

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

    @GetMapping("/search")
    public List<UserSearchResult> search(@RequestParam("q") String query, Authentication authentication) {
        return userService.searchUsers(query, authentication.getName());
    }

    @GetMapping("/{username}")
    public PublicUserProfileResponse publicProfile(@PathVariable String username) {
        return userService.getPublicProfile(username);
    }

    @PatchMapping("/me/username")
    public UserProfileResponse updateUsername(@Valid @RequestBody UpdateUsernameRequest request, Authentication authentication) {
        return userService.updateUsername(authentication.getName(), request.getUsername());
    }
}
