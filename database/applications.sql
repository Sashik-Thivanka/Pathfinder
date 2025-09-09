-- Create applications table
CREATE TABLE IF NOT EXISTS applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    job_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    telephone VARCHAR(20) NOT NULL,
    email VARCHAR(100) NOT NULL,
    cv_path VARCHAR(255) NOT NULL,
    motivation_letter_path VARCHAR(255) NOT NULL,
    additional_info TEXT,
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    application_date DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (job_id) REFERENCES jobs(id),
    UNIQUE KEY unique_application (user_id, job_id)
);
