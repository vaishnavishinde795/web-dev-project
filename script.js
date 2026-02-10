// Initialize students array from localStorage
let students = JSON.parse(localStorage.getItem('students')) || [];
let attendanceRecords = JSON.parse(localStorage.getItem('attendanceRecords')) || {};
let filteredStudents = [...students];

// Set today's date by default
document.addEventListener('DOMContentLoaded', () => {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('attendanceDate').value = today;
    renderStudents();
    updateSummary();
});

// Add a new student
function addStudent() {
    const nameInput = document.getElementById('studentName');
    const emailInput = document.getElementById('studentEmail');
    
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (!name || !email) {
        alert('Please enter both name and email');
        return;
    }

    if (!isValidEmail(email)) {
        alert('Please enter a valid email');
        return;
    }

    // Check if student already exists
    if (students.some(s => s.email === email)) {
        alert('Student with this email already exists');
        return;
    }

    const student = {
        id: Date.now(),
        name: name,
        email: email,
        dateAdded: new Date().toLocaleDateString()
    };

    students.push(student);
    saveToLocalStorage();
    renderStudents();
    
    nameInput.value = '';
    emailInput.value = '';
    nameInput.focus();
}

// Render students in the table
function renderStudents() {
    const studentList = document.getElementById('studentList');
    studentList.innerHTML = '';

    const displayStudents = filteredStudents.length > 0 ? filteredStudents : (filteredStudents = students);

    if (displayStudents.length === 0) {
        studentList.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;">No students added yet</td></tr>';
        return;
    }

    const selectedDate = document.getElementById('attendanceDate').value;
    
    displayStudents.forEach(student => {
        const row = document.createElement('tr');
        
        const attendance = attendanceRecords[selectedDate] || {};
        const studentAttendance = attendance[student.id] || null;
        
        // Calculate attendance percentage
        let totalDays = 0;
        let presentDays = 0;
        Object.keys(attendanceRecords).forEach(date => {
            if (attendanceRecords[date][student.id]) {
                totalDays++;
                if (attendanceRecords[date][student.id] === 'present') {
                    presentDays++;
                }
            }
        });
        
        const attendancePercent = totalDays === 0 ? 0 : ((presentDays / totalDays) * 100).toFixed(1);
        const percentClass = attendancePercent < 75 ? 'low' : attendancePercent < 90 ? 'medium' : 'high';
        
        row.innerHTML = `
            <td><strong>${student.name}</strong></td>
            <td>${student.email}</td>
            <td>
                <input type="radio" name="attendance-${student.id}" value="present" 
                    ${studentAttendance === 'present' ? 'checked' : ''} 
                    onchange="markAttendance('${student.id}', 'present')">
            </td>
            <td>
                <input type="radio" name="attendance-${student.id}" value="absent" 
                    ${studentAttendance === 'absent' ? 'checked' : ''} 
                    onchange="markAttendance('${student.id}', 'absent')">
            </td>
            <td>
                <span class="percent-badge ${percentClass}">${attendancePercent}%</span>
            </td>
            <td>
                <button class="btn-delete" onclick="deleteStudent('${student.id}')">Delete</button>
            </td>
        `;
        
        studentList.appendChild(row);
    });
}

// Mark attendance for a student
function markAttendance(studentId, status) {
    const date = document.getElementById('attendanceDate').value;
    
    if (!attendanceRecords[date]) {
        attendanceRecords[date] = {};
    }
    
    attendanceRecords[date][studentId] = status;
    saveToLocalStorage();
    updateSummary();
}

// Delete a student
function deleteStudent(studentId) {
    if (confirm('Are you sure you want to delete this student?')) {
        students = students.filter(s => s.id != studentId);
        
        // Remove attendance records for this student
        Object.keys(attendanceRecords).forEach(date => {
            delete attendanceRecords[date][studentId];
        });
        
        saveToLocalStorage();
        renderStudents();
        updateSummary();
    }
}

// Update attendance summary
function updateSummary() {
    const selectedDate = document.getElementById('attendanceDate').value;
    const attendance = attendanceRecords[selectedDate] || {};
    
    let presentCount = 0;
    let absentCount = 0;
    
    Object.values(attendance).forEach(status => {
        if (status === 'present') presentCount++;
        if (status === 'absent') absentCount++;
    });
    
    const totalStudents = students.length;
    const notMarked = totalStudents - presentCount - absentCount;
    
    const summaryDiv = document.getElementById('summary');
    
    if (totalStudents === 0) {
        summaryDiv.innerHTML = '<p>No students added yet.</p>';
    } else {
        summaryDiv.innerHTML = `
            <div class="summary-item">
                <strong>Date:</strong> ${selectedDate ? new Date(selectedDate).toLocaleDateString() : 'N/A'}
            </div>
            <div class="summary-item">
                <strong>Total Students:</strong> ${totalStudents}
            </div>
            <div class="summary-item">
                <strong style="color: #27ae60;">Present:</strong> ${presentCount} (${((presentCount/totalStudents)*100).toFixed(1)}%)
            </div>
            <div class="summary-item">
                <strong style="color: #e74c3c;">Absent:</strong> ${absentCount} (${((absentCount/totalStudents)*100).toFixed(1)}%)
            </div>
            <div class="summary-item">
                <strong style="color: #f39c12;">Not Marked:</strong> ${notMarked} (${((notMarked/totalStudents)*100).toFixed(1)}%)
            </div>
        `;
    }
}

// Date change listener
document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.getElementById('attendanceDate');
    if (dateInput) {
        dateInput.addEventListener('change', () => {
            renderStudents();
            updateSummary();
        });
    }
});

// Export attendance report
function exportAttendance() {
    if (students.length === 0) {
        alert('No students to export');
        return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';
    
    // Header
    csvContent += 'Student Name,Email,Date Added,';
    
    // Get all dates
    const dates = Object.keys(attendanceRecords).sort();
    csvContent += dates.join(',') + '\n';
    
    // Student data
    students.forEach(student => {
        csvContent += `"${student.name}","${student.email}","${student.dateAdded}",`;
        
        dates.forEach(date => {
            const status = attendanceRecords[date] && attendanceRecords[date][student.id] ? 
                          (attendanceRecords[date][student.id] === 'present' ? 'P' : 'A') : '-';
            csvContent += status;
            if (date !== dates[dates.length - 1]) csvContent += ',';
        });
        
        csvContent += '\n';
    });
    
    // Create download link
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `attendance_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    
    link.click();
    document.body.removeChild(link);
}

// Clear all data
function clearAll() {
    if (confirm('Are you sure you want to clear ALL data? This cannot be undone!')) {
        students = [];
        attendanceRecords = {};
        saveToLocalStorage();
        renderStudents();
        updateSummary();
        alert('All data cleared successfully');
    }
}

// Save to localStorage
function saveToLocalStorage() {
    localStorage.setItem('students', JSON.stringify(students));
    localStorage.setItem('attendanceRecords', JSON.stringify(attendanceRecords));
}

// Email validation
function isValidEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Filter students by search
function filterStudents() {
    const searchTerm = document.getElementById('searchStudent').value.toLowerCase();
    filteredStudents = students.filter(student => 
        student.name.toLowerCase().includes(searchTerm) || 
        student.email.toLowerCase().includes(searchTerm)
    );
    renderStudents();
}

// Show detailed statistics
function showDetailedStats() {
    if (students.length === 0) {
        alert('No students to analyze');
        return;
    }

    let statsHTML = '<table style="width: 100%; border-collapse: collapse; margin-top: 10px;">';
    statsHTML += '<tr style="background: #667eea; color: white;"><th style="padding: 10px; border: 1px solid #ddd;">Student Name</th><th style="padding: 10px; border: 1px solid #ddd;">Present</th><th style="padding: 10px; border: 1px solid #ddd;">Absent</th><th style="padding: 10px; border: 1px solid #ddd;">Total Days</th><th style="padding: 10px; border: 1px solid #ddd;">Attendance %</th></tr>';
    
    students.forEach(student => {
        let present = 0;
        let absent = 0;
        
        Object.keys(attendanceRecords).forEach(date => {
            if (attendanceRecords[date][student.id] === 'present') present++;
            else if (attendanceRecords[date][student.id] === 'absent') absent++;
        });
        
        const total = present + absent;
        const percent = total === 0 ? 0 : ((present / total) * 100).toFixed(1);
        
        statsHTML += `<tr style="background: ${percent < 75 ? '#ffebee' : percent < 90 ? '#fff3e0' : '#e8f5e9'}; border-bottom: 1px solid #ddd;">
            <td style="padding: 10px; border: 1px solid #ddd;">${student.name}</td>
            <td style="padding: 10px; border: 1px solid #ddd; color: #27ae60; font-weight: bold;">${present}</td>
            <td style="padding: 10px; border: 1px solid #ddd; color: #e74c3c; font-weight: bold;">${absent}</td>
            <td style="padding: 10px; border: 1px solid #ddd;">${total}</td>
            <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">${percent}%</td>
        </tr>`;
    });
    
    statsHTML += '</table>';
    
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;';
    
    const content = document.createElement('div');
    content.style.cssText = 'background: white; padding: 30px; border-radius: 10px; max-width: 800px; max-height: 80vh; overflow-y: auto; box-shadow: 0 10px 40px rgba(0,0,0,0.3);';
    content.innerHTML = `<h2 style="margin-top: 0; color: #667eea;">Detailed Attendance Statistics</h2>${statsHTML}<button onclick="this.parentElement.parentElement.remove()" style="margin-top: 20px; padding: 10px 25px; background: #667eea; color: white; border: none; border-radius: 5px; cursor: pointer;">Close</button>`;
    
    modal.appendChild(content);
    document.body.appendChild(modal);
}
