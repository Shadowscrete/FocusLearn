package com.csitg5g6.focuslearn.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "accessibility_profile")
public class AccessibilityProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) @jakarta.persistence.Column(name = "id")
    private Long profileID;

    @JsonIgnore
    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    // Every column is NOT NULL in Supabase, so each setting starts with a default.
    private String fontFamily = "Fredoka";
    private Integer fontSize = 16;
    private String colorTheme = "light";
    private Boolean focusModeDefault = false;
    private Float ttsSpeed = 1.0f;
    private Float lineSpacing = 1.0f;
    private Float letterSpacing = 0.0f;

    public Long getProfileID() {
        return profileID;
    }

    public void setProfileID(Long profileID) {
        this.profileID = profileID;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getFontFamily() {
        return fontFamily;
    }

    public void setFontFamily(String fontFamily) {
        this.fontFamily = fontFamily;
    }

    public Integer getFontSize() {
        return fontSize;
    }

    public void setFontSize(Integer fontSize) {
        this.fontSize = fontSize;
    }

    public String getColorTheme() {
        return colorTheme;
    }

    public void setColorTheme(String colorTheme) {
        this.colorTheme = colorTheme;
    }

    public Boolean getFocusModeDefault() {
        return focusModeDefault;
    }

    public void setFocusModeDefault(Boolean focusModeDefault) {
        this.focusModeDefault = focusModeDefault;
    }

    public Float getTtsSpeed() {
        return ttsSpeed;
    }

    public void setTtsSpeed(Float ttsSpeed) {
        this.ttsSpeed = ttsSpeed;
    }

    public Float getLineSpacing() {
        return lineSpacing;
    }

    public void setLineSpacing(Float lineSpacing) {
        this.lineSpacing = lineSpacing;
    }

    public Float getLetterSpacing() {
        return letterSpacing;
    }

    public void setLetterSpacing(Float letterSpacing) {
        this.letterSpacing = letterSpacing;
    }
}
