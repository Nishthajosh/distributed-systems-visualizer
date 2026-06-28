package com.dynamolab;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DynamoLabApplication {
    public static void main(String[] args) {
        SpringApplication.run(DynamoLabApplication.class, args);
    }
}
