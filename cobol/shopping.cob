identification division.
program-id. shopping-checkout.

environment division.
configuration section.
repository. function all intrinsic.

data division.
working-storage section.
01 ws-count          pic 99.
01 ws-index          pic 99.
01 ws-product-id     pic 99.
01 ws-quantity       pic 999.
01 ws-unit-price     pic 9(5).
01 ws-stock          pic 999.
01 ws-line-total     pic 9(7).
01 ws-subtotal       pic 9(9) value 0.
01 ws-valid          pic X value "Y".
01 ws-message        pic X(60).
01 ws-input-line     pic X(100).
01 ws-id-text        pic X(2).
01 ws-qty-text       pic X(3).

procedure division.
main.
    accept ws-input-line
    if function trim(ws-input-line) = spaces
        display "STATUS|ERROR"
        display "ERROR|Missing cart item count."
        stop run
    end-if

    move function numval(ws-input-line) to ws-count
    if ws-count < 1 or ws-count > 20
        display "STATUS|ERROR"
        display "ERROR|Cart must contain between 1 and 20 item types."
        stop run
    end-if

    perform varying ws-index from 1 by 1 until ws-index > ws-count
        accept ws-input-line
        move spaces to ws-id-text ws-qty-text
        unstring ws-input-line delimited by all spaces
            into ws-id-text ws-qty-text
        end-unstring

        if function test-numval(ws-id-text) not = 0
            move "N" to ws-valid
            move "Invalid product ID." to ws-message
        else
            if function test-numval(ws-qty-text) not = 0
                move "N" to ws-valid
                move "Invalid quantity." to ws-message
            else
                move function numval(ws-id-text) to ws-product-id
                move function numval(ws-qty-text) to ws-quantity
                perform validate-and-calculate
            end-if
        end-if
    end-perform

    if ws-valid = "Y"
        display "STATUS|OK"
        display "TOTAL|" ws-subtotal
    else
        display "STATUS|ERROR"
        display "ERROR|" function trim(ws-message)
    end-if
    stop run.

validate-and-calculate.
    evaluate ws-product-id
        when 1 move 499 to ws-unit-price move 12 to ws-stock
        when 2 move 699 to ws-unit-price move 8 to ws-stock
        when 3 move 999 to ws-unit-price move 6 to ws-stock
        when 4 move 799 to ws-unit-price move 7 to ws-stock
        when 5 move 299 to ws-unit-price move 15 to ws-stock
        when 6 move 199 to ws-unit-price move 20 to ws-stock
        when 7 move 249 to ws-unit-price move 18 to ws-stock
        when 8 move 349 to ws-unit-price move 10 to ws-stock
        when 9 move 179 to ws-unit-price move 14 to ws-stock
        when other
            move "N" to ws-valid
            move "Product ID does not exist." to ws-message
    end-evaluate

    if ws-valid = "Y"
        if ws-quantity < 1
            move "N" to ws-valid
            move "Quantity must be at least one." to ws-message
        else
            if ws-quantity > ws-stock
                move "N" to ws-valid
                move "Requested quantity exceeds available stock." to ws-message
            else
                compute ws-line-total = ws-unit-price * ws-quantity
                compute ws-subtotal = ws-subtotal + ws-line-total
            end-if
        end-if
    end-if.
