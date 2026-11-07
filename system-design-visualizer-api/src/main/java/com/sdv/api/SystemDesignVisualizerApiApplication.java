package com.sdv.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

// @SpringBootApplication is a shortcut for three annotations at once:
// it marks this as the app's configuration root, turns on Spring's
// auto-configuration (which sets up the web server, JPA, etc. for us
// based on what's on the classpath), and tells Spring to scan this
// package and everything under it for components (@RestController,
// @Service, @Repository, and so on).
@SpringBootApplication
public class SystemDesignVisualizerApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(SystemDesignVisualizerApiApplication.class, args);
    }
}
