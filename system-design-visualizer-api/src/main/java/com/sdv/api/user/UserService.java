package com.sdv.api.user;

import com.sdv.api.user.dto.UserProfileResponse;
import com.sdv.api.user.dto.PublicUserProfileResponse;
import com.sdv.api.diagram.DiagramService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import com.sdv.api.user.dto.UserSearchResult;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final DiagramService diagramService;

    public UserService(UserRepository userRepository, DiagramService diagramService) {
        this.userRepository = userRepository;
        this.diagramService = diagramService;
    }

    public UserProfileResponse getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Your account couldn't be found. Please sign in again."));
        return new UserProfileResponse(user.getUsername(), user.getEmail(), user.getCreatedAt());
    }

    public List<UserSearchResult> searchUsers(String query, String currentUsername) {
        String normalized = query == null ? "" : query.trim();
        if (normalized.length() < 2) return List.of();
        return userRepository.findTop20ByUsernameContainingIgnoreCaseOrderByUsernameAsc(normalized)
                .stream()
                .filter(user -> !user.getUsername().equalsIgnoreCase(currentUsername))
                .map(user -> new UserSearchResult(user.getUsername()))
                .toList();
    }

    public PublicUserProfileResponse getPublicProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "That user profile couldn't be found."));
        return new PublicUserProfileResponse(user.getUsername(), user.getCreatedAt(),
                diagramService.listPublicForOwner(user.getId()));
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
