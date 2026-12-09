package com.grydfynd.opengame.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public class JoinOpenGameRequest {

    @Min(value = 1, message = "Group size must be at least 1")
    @Max(value = 10, message = "Group size cannot exceed 10")
    private int groupSize = 1;

    @Size(max = 255, message = "Note must be at most 255 characters")
    private String note;

    public int getGroupSize() { return groupSize; }
    public void setGroupSize(int groupSize) { this.groupSize = groupSize; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
