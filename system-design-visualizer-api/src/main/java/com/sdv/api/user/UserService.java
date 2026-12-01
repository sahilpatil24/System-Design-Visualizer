package com.sdv.api.user;

import com.sdv.api.user.dto.UserProfileResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserProfileResponse getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Your account couldn't be found. Please sign in again."));
        return new UserProfileResponse(user.getUsername(), user.getEmail(), user.getCreatedAt());
    }

    // Renaming changes the value our JWTs use as their subject. A token
    // issued before this change still has the OLD username encoded in
    // it, so it stops matching this user on the next request. We don't
    // try to paper over that server-side — the frontend logs the user
    // out immediately after a successful rename and has them log back
    // in, which issues a fresh, correctly-matching token.
    public UserProfileResponse updateUsername(String currentUsername, String newUsername) {
        if (!currentUsername.equals(newUsername) && userRepository.existsByUsername(newUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is already taken");
        }
        User user = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Your account couldn't be found. Please sign in again."));
        user.setUsername(newUsername);
        userRepository.save(user);
        return new UserProfileResponse(user.getUsername(), user.getEmail(), user.getCreatedAt());
    }
}
