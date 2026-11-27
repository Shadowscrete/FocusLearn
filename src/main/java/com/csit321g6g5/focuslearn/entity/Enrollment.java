package com.csitg5g6.focuslearn.entity;
import jakarta.persistence.*; import java.time.OffsetDateTime;
@Entity @Table(name="enrollment",uniqueConstraints=@UniqueConstraint(columnNames={"user_id","course_id"}))
public class Enrollment {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @jakarta.persistence.Column(name = "enrollment_id") private Long enrollmentID;
 @ManyToOne @JoinColumn(name="user_id",nullable=false) private User user;
 @ManyToOne @JoinColumn(name="course_id",nullable=false) private Course course;
 private OffsetDateTime dateEnrolled=OffsetDateTime.now();
 public Long getEnrollmentID(){return enrollmentID;} public void setEnrollmentID(Long v){enrollmentID=v;}
 public User getUser(){return user;} public void setUser(User v){user=v;}
 public Course getCourse(){return course;} public void setCourse(Course v){course=v;}
 public OffsetDateTime getDateEnrolled(){return dateEnrolled;} public void setDateEnrolled(OffsetDateTime v){dateEnrolled=v;}
}
