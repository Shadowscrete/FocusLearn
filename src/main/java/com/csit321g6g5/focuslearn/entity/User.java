package com.csitg5g6.focuslearn.entity;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import com.fasterxml.jackson.annotation.JsonIgnore;
@Entity @Table(name="users")
public class User {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @jakarta.persistence.Column(name = "id") private Long userID;
 @Column(nullable=false, unique=true) private String username;
 @Column(nullable=false, unique=true) private String email;
 @Column(nullable=false) private String passwordHash;
 @Column(nullable=false) private String role;
 private OffsetDateTime createdAt=OffsetDateTime.now();
 @JsonIgnore @OneToOne(mappedBy="user", cascade=CascadeType.ALL) private AccessibilityProfile accessibilityProfile;
 @JsonIgnore @OneToOne(mappedBy="user", cascade=CascadeType.ALL) private UserStreak userStreak;
 public Long getUserID(){return userID;} public void setUserID(Long v){userID=v;}
 public String getUsername(){return username;} public void setUsername(String v){username=v;}
 public String getEmail(){return email;} public void setEmail(String v){email=v;}
 @JsonIgnore
 public String getPasswordHash(){return passwordHash;} public void setPasswordHash(String v){passwordHash=v;}
 public String getRole(){return role;} public void setRole(String v){role=v;}
 public OffsetDateTime getCreatedAt(){return createdAt;} public void setCreatedAt(OffsetDateTime v){createdAt=v;}
}
