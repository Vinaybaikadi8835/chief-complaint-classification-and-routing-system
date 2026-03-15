def allocate_token(doctor_id,date,priority):

    max_tokens = get_max_tokens()

    booked = get_current_bookings()

    if booked < max_tokens:

        token = booked + 1

        return token

    else:

        lowest_priority_patient = find_lowest_priority()

        if priority < lowest_priority:

            replace_patient()

            return token

        else:

            return "no_slot"