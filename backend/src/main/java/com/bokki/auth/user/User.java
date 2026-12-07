package com.bokki.auth.user;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 소셜 로그인으로 만든 사용자. 이메일은 저장하지 않고 표시 이름만 둔다. */
@Entity
@Table(name = "users")
public class User {

    @Id
    private UUID id;

    /** "<provider>:<제공자 사용자 id>" 형식. 같은 사람이 다시 로그인했는지 알아보는 키다. */
    @Column(name = "auth_id", nullable = false, updatable = false)
    private String authId;

    private String provider;

    @Column(name = "display_name")
    private String displayName;

    protected User() {
    }

    public UUID getId() {
        return id;
    }

    public String getAuthId() {
        return authId;
    }

    public String getProvider() {
        return provider;
    }

    public String getDisplayName() {
        return displayName;
    }
}
