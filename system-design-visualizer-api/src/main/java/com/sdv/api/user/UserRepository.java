package com.sdv.api.user;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

// Extending JpaRepository<User, Long> gives us a full set of CRUD methods
// (save, findById, findAll, delete, ...) for free — we didn't write any of
// those, Spring generates an implementation of this interface at startup.
//
// The two methods below follow Spring Data's "derived query" naming
// convention: Spring reads the method name itself and builds the SQL query
// from it. findByUsername -> "SELECT * FROM app_user WHERE username = ?".
// No SQL or query annotation needed for simple cases like this.
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    List<User> findTop20ByUsernameContainingIgnoreCaseOrderByUsernameAsc(String query);
}
